-- Pegar en Supabase → SQL Editor → Run. Una sola transacción: si algo falla, no cambia nada.
-- 060: la factura del proveedor solo es «repetida» si de verdad es la misma (CUFE, o número sin fecha ni CUFE distintos). No toca datos.
begin;
-- 060 · Factura de proveedor «repetida» que no lo era (01/12/2026, Carlos: «no se podían subir, daban duplicadas»).
-- Hasta hoy bastaba el mismo número (solo letras y cifras) con el mismo proveedor para bloquear la compra, aunque la fecha
-- o el CUFE dijeran que era otra factura (p. ej. una foto leída con el número de la resolución DIAN, o un proveedor que
-- reinicia la numeración). Ahora la misma factura es:
--   · el mismo CUFE (con cualquier proveedor), o
--   · el mismo número con el mismo proveedor, salvo que las dos tengan fecha y sean distintas, o las dos tengan CUFE y sea distinto.
-- Un número sin ninguna cifra no identifica una factura (p. ej. solo «FE»): no cuenta como repetida por número.
-- Cambia: el índice único por número exacto (se quita: lo cubre el control), el disparador y registrar_compra (solo su
-- control de repetida y la clave de su candado). No toca datos.

create or replace function factura_clave(t text) returns text language sql immutable as $$
  select regexp_replace(upper(coalesce(t, '')), '[^A-Z0-9]', '', 'g')
$$;

-- La compra vigente que ya es esta factura (o ninguna). p_excluir: la propia compra al editarla.
create or replace function factura_ya_registrada(p_emp uuid, p_prov uuid, p_numero text, p_fecha date, p_cufe text, p_excluir uuid)
returns compras language plpgsql stable security definer set search_path = public as $$
declare v compras;
begin
  if nullif(trim(p_cufe), '') is not null then
    select * into v from compras c where c.empresa_id = p_emp and c.estado <> 'anulada' and c.id is distinct from p_excluir
       and lower(c.cufe_proveedor) = lower(trim(p_cufe)) limit 1;
    if found then return v; end if;
  end if;
  if factura_clave(p_numero) !~ '[0-9]' then return null; end if;
  select * into v from compras c where c.empresa_id = p_emp and c.proveedor_id = p_prov and c.estado <> 'anulada' and c.id is distinct from p_excluir
     and factura_clave(c.numero_factura) = factura_clave(p_numero)
     and not (c.fecha_factura is not null and p_fecha is not null and c.fecha_factura <> p_fecha)
     and not (c.cufe_proveedor is not null and nullif(trim(p_cufe), '') is not null and lower(c.cufe_proveedor) <> lower(trim(p_cufe)))
   order by c.creado desc limit 1;
  if found then return v; end if;
  return null;
end $$;
revoke execute on function factura_ya_registrada(uuid, uuid, text, date, text, uuid) from public, anon, authenticated;

drop index if exists compras_factura_unica;

create or replace function compras_factura_repetida() returns trigger language plpgsql security definer set search_path = public as $$
declare v compras;
begin
  if new.estado = 'anulada' then return new; end if;
  select * into v from factura_ya_registrada(new.empresa_id, new.proveedor_id, new.numero_factura, new.fecha_factura, new.cufe_proveedor, new.id);
  if v.id is null then return new; end if;
  if new.cufe_proveedor is not null and lower(v.cufe_proveedor) = lower(new.cufe_proveedor) then
    raise exception 'Esta factura (mismo CUFE) ya está registrada como % de % (compra N.º %)', v.numero_factura, (select nombre from proveedores where id = v.proveedor_id), v.numero using errcode = '23505';
  end if;
  raise exception 'La factura % ya está registrada como % (compra N.º %)', new.numero_factura, v.numero_factura, v.numero using errcode = '23505';
end $$;
revoke execute on function compras_factura_repetida() from public, anon, authenticated;
drop trigger if exists compras_factura_repetida on compras;
create trigger compras_factura_repetida before insert or update of numero_factura, proveedor_id, cufe_proveedor, fecha_factura on compras
  for each row execute function compras_factura_repetida();

create or replace function registrar_compra(p jsonb) returns jsonb
language plpgsql security definer set search_path = public set jit = off as $$
declare
  v_emp uuid := (p ->> 'empresa_id')::uuid; v_sede uuid := (p ->> 'sede_id')::uuid; v_rol text := rol_en((p ->> 'empresa_id')::uuid);
  v_gerencia boolean; v_prov proveedores; v_fact text := upper(trim(coalesce(p ->> 'numero_factura', '')));
  v_fecha date := (p ->> 'fecha_factura')::date; v_cond text := coalesce(nullif(p ->> 'condicion', ''), 'contado'); v_vence date := (p ->> 'vence_pago')::date;
  v_papel numeric := (p ->> 'total_papel')::numeric; v_id uuid := gen_random_uuid(); v_num integer; v_ya compras;
  x jsonb; i integer; v_prod productos; v_unid integer; v_bon integer; v_con integer := 0; v_n integer; v_costea boolean; k jsonb;
  v_cost jsonb := '[]'; v_sub numeric := 0; v_des numeric := 0; v_iva numeric := 0; v_tot numeric := 0;
  v_entrada jsonb := '[]'; v_lote uuid; v_stock integer; v_despues integer; v_cl jsonb; v_estado text; v_falta text;
begin
  if coalesce(v_rol, '') not in ('dueno', 'admin', 'bodeguero') then
    raise exception 'Solo el dueño, el administrador o la bodega registran compras' using errcode = '42501';
  end if;
  v_gerencia := v_rol in ('dueno', 'admin');
  if (p ->> 'idem_key') is not null then
    perform pg_advisory_xact_lock(hashtext('compra-idem:' || v_emp::text || ':' || (p ->> 'idem_key')));
    select * into v_ya from compras where empresa_id = v_emp and idem_key = p ->> 'idem_key';
    if found then
      return jsonb_build_object('id', v_ya.id, 'numero', v_ya.numero, 'estado', v_ya.estado, 'total', v_ya.total, 'repetida', true);
    end if;
  end if;
  if not exists (select 1 from sedes where id = v_sede and empresa_id = v_emp) then raise exception 'Sede no válida' using errcode = 'P0001'; end if;
  select * into v_prov from proveedores where id = (p ->> 'proveedor_id')::uuid and empresa_id = v_emp;
  if not found then raise exception 'Elige el proveedor' using errcode = 'P0001'; end if;
  if not v_prov.activo then raise exception 'El proveedor % está inactivo', v_prov.nombre using errcode = 'P0001'; end if;
  if length(v_fact) = 0 or length(v_fact) > 40 then raise exception 'Escribe el número de la factura del proveedor' using errcode = 'P0001'; end if;
  if v_fecha is null then raise exception 'Pon la fecha de la factura' using errcode = 'P0001'; end if;
  if v_fecha > current_date then raise exception 'La fecha de la factura no puede ser futura' using errcode = 'P0001'; end if;
  if v_fecha < current_date - 730 then raise exception 'La fecha de la factura tiene más de dos años: revísala' using errcode = 'P0001'; end if;
  if v_cond not in ('contado', 'credito') then raise exception 'Condición de pago no válida' using errcode = 'P0001'; end if;
  if v_cond = 'contado' then v_vence := v_fecha;
  else
    v_vence := coalesce(v_vence, v_fecha + nullif(v_prov.plazo_dias, 0));
    if v_vence is null then raise exception 'Pon la fecha en que vence el pago' using errcode = 'P0001'; end if;
    if v_vence < v_fecha then raise exception 'El vencimiento del pago no puede ser antes de la fecha de la factura' using errcode = 'P0001'; end if;
    if v_vence > v_fecha + 365 then raise exception 'El plazo de pago no puede pasar de un año' using errcode = 'P0001'; end if;
  end if;
  if v_papel is not null and (v_papel < 0 or v_papel > 10000000000 or v_papel <> round(v_papel, 2)) then raise exception 'Revisa el total de la factura' using errcode = 'P0001'; end if;
  if jsonb_typeof(p -> 'lineas') <> 'array' or jsonb_array_length(p -> 'lineas') = 0 then raise exception 'Agrega al menos un producto' using errcode = 'P0001'; end if;
  if jsonb_array_length(p -> 'lineas') > 500 then raise exception 'Máximo 500 líneas por compra' using errcode = 'P0001'; end if;

  -- Una factura de un proveedor se registra una sola vez (candado por factura para dos envíos simultáneos).
  -- 060: misma factura = mismo CUFE, o mismo número (solo letras y cifras) sin fechas ni CUFE que digan lo contrario.
  perform pg_advisory_xact_lock(hashtext('compra-factura:' || v_emp::text || ':' || v_prov.id::text || ':' || factura_clave(v_fact)));
  select * into v_ya from factura_ya_registrada(v_emp, v_prov.id, v_fact, v_fecha, nullif(trim(coalesce(p ->> 'cufe_proveedor', '')), ''), null);
  if v_ya.id is not null then
    raise exception 'La factura % de % ya está registrada (compra N.º %)', v_fact, v_prov.nombre, v_ya.numero using errcode = '23505';
  end if;

  -- ¿Se costea ya? Solo la gerencia, y con el costo de todas las líneas (o de ninguna: queda por costear).
  select count(*) filter (where nullif(e ->> 'costo', '') is not null) into v_con from jsonb_array_elements(p -> 'lineas') e;
  v_costea := v_gerencia and v_con > 0;
  if v_costea and v_con < jsonb_array_length(p -> 'lineas') then
    select (select nombre from productos where id = (e ->> 'producto_id')::uuid and empresa_id = v_emp) into v_falta
      from jsonb_array_elements(p -> 'lineas') e where nullif(e ->> 'costo', '') is null limit 1;
    raise exception 'Falta el costo de %: pon el costo de todas las líneas o de ninguna (queda por costear)', coalesce(v_falta, 'un producto') using errcode = 'P0001';
  end if;

  i := 0;
  for x in select * from jsonb_array_elements(p -> 'lineas') loop
    i := i + 1;
    select * into v_prod from productos where id = (x ->> 'producto_id')::uuid and empresa_id = v_emp;
    if not found then raise exception 'Producto no válido' using errcode = 'P0001'; end if;
    v_unid := coalesce((x ->> 'unidades')::integer, 0); v_bon := coalesce((x ->> 'bonificadas')::integer, 0);
    if v_unid < 0 or v_bon < 0 or v_unid + v_bon = 0 or v_unid + v_bon > 1000000 then
      raise exception 'Revisa la cantidad de %', v_prod.nombre using errcode = 'P0001';
    end if;
    if length(trim(coalesce(x ->> 'lote', ''))) = 0 or length(trim(x ->> 'lote')) > 40 then raise exception 'Falta el lote de %', v_prod.nombre using errcode = 'P0001'; end if;
    if v_costea then
      k := compra_costeo(x, v_prod, v_unid);
      v_sub := v_sub + (k ->> 'bruto')::numeric; v_des := v_des + (k ->> 'bruto')::numeric - (k ->> 'base')::numeric;
      v_iva := v_iva + (k ->> 'iva')::numeric; v_tot := v_tot + (k ->> 'total')::numeric;
    else k := null;
    end if;
    v_cost := v_cost || jsonb_build_array(coalesce(k, 'null'::jsonb));
    v_entrada := v_entrada || jsonb_build_object('producto_id', v_prod.id, 'lote', x ->> 'lote', 'vence', nullif(x ->> 'vence', ''), 'unidades', v_unid + v_bon);
  end loop;
  v_estado := case when v_costea then 'registrada' else 'por_costear' end;

  perform pg_advisory_xact_lock(hashtext('compra:' || v_emp::text));
  select coalesce(max(numero), 0) + 1 into v_num from compras where empresa_id = v_emp;
  insert into compras (id, empresa_id, sede_id, numero, proveedor_id, numero_factura, fecha_factura, condicion, vence_pago, subtotal, descuento, iva, total,
                       total_papel, diferencia, cufe_proveedor, observaciones, estado, costeada, costea_usuario, idem_key, usuario_id)
  values (v_id, v_emp, v_sede, v_num, v_prov.id, v_fact, v_fecha, v_cond, v_vence, v_sub, v_des, v_iva, v_tot,
          case when v_gerencia then v_papel end, case when v_costea and v_papel is not null then v_papel - v_tot end,
          nullif(trim(coalesce(p ->> 'cufe_proveedor', '')), ''), nullif(trim(coalesce(p ->> 'observaciones', '')), ''), v_estado,
          case when v_costea then now() end, case when v_costea then auth.uid() end, p ->> 'idem_key', auth.uid());

  -- Productos bloqueados en el mismo orden que la venta y la entrada; existencias de cada lote ANTES de la compra.
  perform pg_advisory_xact_lock(hashtext(y)) from (select distinct e ->> 'producto_id' y from jsonb_array_elements(v_entrada) e order by 1) s;
  perform registrar_entrada(jsonb_build_object('empresa_id', v_emp, 'sede_id', v_sede, 'tipo', 'compra', 'ref_id', v_id, 'lineas', v_entrada,
    'motivo', left('Compra N.º ' || v_num || ' · ' || v_prov.nombre || ' · factura ' || v_fact, 200)));

  i := 0;
  for x in select * from jsonb_array_elements(p -> 'lineas') loop
    i := i + 1;
    select * into v_prod from productos where id = (x ->> 'producto_id')::uuid;
    v_unid := coalesce((x ->> 'unidades')::integer, 0); v_bon := coalesce((x ->> 'bonificadas')::integer, 0);
    select id into v_lote from lotes where sede_id = v_sede and producto_id = v_prod.id and lote = upper(trim(x ->> 'lote'));
    k := v_cost -> (i - 1);
    v_cl := null;
    if jsonb_typeof(k) = 'object' then
      -- Existencias antes de ESTA línea: las de ahora menos lo que entra por esta línea y las siguientes del mismo lote.
      select s.unidades into v_stock from v_stock_lotes s where s.lote_id = v_lote;
      select coalesce(sum(coalesce((e ->> 'unidades')::integer, 0) + coalesce((e ->> 'bonificadas')::integer, 0)), 0) into v_despues
        from jsonb_array_elements(p -> 'lineas') with ordinality o(e, n)
        where o.n >= i and (e ->> 'producto_id')::uuid = v_prod.id and upper(trim(e ->> 'lote')) = upper(trim(x ->> 'lote'));
      v_cl := compra_costo_lote(v_emp, v_lote, greatest(v_stock - v_despues, 0), (k ->> 'base')::numeric, v_unid + v_bon);
      perform compra_precio(v_prod, x);
    end if;
    insert into compra_lineas (empresa_id, compra_id, producto_id, lote_id, unidades, bonificadas, costo, costo_por, costo_unidad_sin_iva, descuento_pct, iva_pct,
                               bruto, base, iva, total, costo_lote, costo_lote_antes, costo_lote_despues, precio_anterior, precio_venta_nuevo, precio_unidad_nuevo)
    values (v_emp, v_id, v_prod.id, v_lote, v_unid, v_bon, (k ->> 'costo')::numeric, k ->> 'costo_por', (k ->> 'costo_unidad')::numeric,
            coalesce((k ->> 'descuento_pct')::numeric, 0), coalesce((k ->> 'iva_pct')::numeric, v_prod.iva),
            (k ->> 'bruto')::numeric, (k ->> 'base')::numeric, (k ->> 'iva')::numeric, (k ->> 'total')::numeric,
            case when k ->> 'base' is not null then round((k ->> 'base')::numeric / (v_unid + v_bon), 6) end,
            (v_cl ->> 'antes')::numeric, (v_cl ->> 'despues')::numeric, v_prod.precio_caja,
            case when v_costea then nullif(x ->> 'precio_venta_nuevo', '')::numeric end, case when v_costea then nullif(x ->> 'precio_unidad_nuevo', '')::numeric end);
  end loop;

  insert into auditoria (empresa_id, usuario_id, accion, entidad, entidad_id, datos)
  values (v_emp, auth.uid(), 'registrar_compra', 'compras', v_id::text, jsonb_build_object('numero', v_num, 'proveedor', v_prov.nombre, 'factura', v_fact,
    'estado', v_estado, 'total', v_tot, 'lineas', i));
  return jsonb_build_object('id', v_id, 'numero', v_num, 'estado', v_estado, 'subtotal', v_sub, 'descuento', v_des, 'iva', v_iva, 'total', v_tot,
    'diferencia', case when v_costea and v_papel is not null then v_papel - v_tot end, 'repetida', false);
end $$;
insert into regenta_migraciones (nombre) values ('060_factura_repetida_fecha.sql') on conflict do nothing;
commit;
