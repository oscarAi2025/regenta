-- Pegar en Supabase → SQL Editor → Run. Una sola transacción: si algo falla, no cambia nada.
-- 063: aviso y candado de venta por debajo del costo (trigger en ventas + vista previa para la caja). No toca datos ni registrar_venta.
begin;
-- 063 · Venta por debajo del costo: aviso en la caja y candado en la base (15/12/2026).
-- Caso real (Farmagenéricos): precios de línea cambiados a mano, con el IVA incluido casi igual al costo sin IVA; 16 líneas
-- se facturaron por debajo de lo que costó el lote (Crema Yodora 12 g: costo $3.118 + IVA = $3.710, cobrada a $3.230 con IVA)
-- y nadie se enteró.
--
-- Regla: cada línea se compara con el costo de los lotes que descuenta (lote_costos.costo_unidad × unidades).
--  · Responsable de IVA: el costo es sin IVA y se compara con la base de la línea (sin IVA, tras descuentos).
--  · No responsable: su costo ya trae el IVA pagado (042) y no cobra IVA: se compara con el total de la línea.
--  · Lotes sin costo, o con un costo que no cuadra (más de 3 veces el precio por unidad sin IVA, la misma regla de
--    «costo por revisar» de los reportes), no avisan: no se bloquea una venta por un dato mal cargado.
--  · Diferencias de menos de $1 en la línea no cuentan (redondeo del precio con IVA).
-- La cajera no puede registrar una venta con líneas bajo costo (la autoriza el dueño o el administrador haciendo la venta);
-- el dueño y el administrador la confirman a propósito (regenta.bajo_costo = '1'); queda en la auditoría. Las ventas hechas
-- sin internet ya se cobraron en el mostrador: entran y quedan en la auditoría.
-- No toca registrar_venta (en producción su texto trae \r\n): un trigger AFTER INSERT en ventas revisa las líneas, que
-- registrar_venta inserta antes que la venta. No toca datos.

-- Costo por unidad que cuenta para el aviso: null si no hay o si no cuadra con el precio (costo por revisar).
create or replace function costo_aviso_unidad(p_costo numeric, p_precio_caja numeric, p_precio_unidad numeric, p_upc integer, p_iva numeric)
returns numeric language sql immutable set search_path = public as $$
  select case
    when p_costo is null or p_costo <= 0 then null
    when coalesce(p_precio_unidad, p_precio_caja / greatest(coalesce(p_upc, 1), 1)) / (1 + coalesce(p_iva, 0) / 100) > 0
      and p_costo > 3 * coalesce(p_precio_unidad, p_precio_caja / greatest(coalesce(p_upc, 1), 1)) / (1 + coalesce(p_iva, 0) / 100) then null
    else p_costo end
$$;

-- Vista previa para la caja: las mismas cuentas de registrar_venta (precio de hoy, descuento de la línea y general, lotes
-- FEFO vigentes de la sede) sin registrar nada. A la cajera solo le dice si la línea está bajo costo, nunca cifras.
create or replace function revisar_costo_venta(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $$
declare
  v_emp uuid := (p ->> 'empresa_id')::uuid;
  v_sede uuid := (p ->> 'sede_id')::uuid;
  v_rol text := coalesce(rol_en(v_emp), '');
  v_ger boolean;
  v_resp boolean;
  v_dgen numeric := coalesce((p ->> 'descuento_pct')::numeric, 0);
  ln jsonb; i integer := -1;
  v_prod productos;
  v_pres text; v_cant numeric; v_unid integer; v_precio numeric; v_dpct numeric; v_bruto numeric; v_linea numeric; v_ing numeric;
  v_falta integer; v_toma integer; v_disp integer; v_usado jsonb := '{}'::jsonb;
  r record; v_c numeric; v_und_c integer; v_costo numeric; v_ing_c numeric; v_perdida numeric; v_upp integer; v_npres numeric;
  v_sal jsonb := '[]'::jsonb; v_fila jsonb;
begin
  if v_rol not in ('dueno', 'admin', 'cajero') then raise exception 'No tienes permiso para vender en esta empresa' using errcode = '42501'; end if;
  v_ger := v_rol in ('dueno', 'admin');
  select coalesce(e.responsable_iva, true) into v_resp from empresas e where e.id = v_emp;
  if v_dgen < 0 or v_dgen >= 100 then v_dgen := 0; end if;
  for ln in select * from jsonb_array_elements(coalesce(p -> 'lineas', '[]'::jsonb)) loop
    i := i + 1;
    select * into v_prod from productos x where x.id = (ln ->> 'producto_id')::uuid and x.empresa_id = v_emp and x.activo;
    if not found then continue; end if;
    v_pres := coalesce(ln ->> 'presentacion', 'caja');
    v_cant := (ln ->> 'cantidad')::numeric;
    if v_cant is null or v_cant <= 0 then continue; end if;
    if v_pres = 'unidad' then
      if v_prod.precio_unidad is null then continue; end if;
      v_unid := v_cant; v_precio := v_prod.precio_unidad; v_upp := 1;
    else
      v_unid := v_cant * v_prod.unidades_por_caja; v_precio := v_prod.precio_caja; v_upp := greatest(v_prod.unidades_por_caja, 1);
    end if;
    v_dpct := least(greatest(coalesce((ln ->> 'descuento_pct')::numeric, 0), 0), 99.999999);
    v_dpct := 100 - (100 - v_dpct) * (100 - v_dgen) / 100;
    v_bruto := round(v_precio * v_cant, 2);
    v_linea := case when v_dpct > 0 then round(v_bruto * (100 - v_dpct) / 100, 0) else v_bruto end;
    v_ing := case when v_resp then v_linea / (1 + v_prod.iva / 100) else v_linea end;
    v_falta := v_unid; v_und_c := 0; v_costo := 0;
    for r in
      select s.lote_id, s.unidades, lc.costo_unidad from v_stock_lotes s left join lote_costos lc on lc.lote_id = s.lote_id
      where s.producto_id = v_prod.id and s.sede_id = v_sede and s.unidades > 0 and (s.vence is null or s.vence >= current_date) and not s.bloqueado
      order by s.vence nulls last, s.lote_id
    loop
      exit when v_falta = 0;
      v_disp := r.unidades - coalesce((v_usado ->> r.lote_id::text)::integer, 0);
      continue when v_disp <= 0;
      v_toma := least(v_falta, v_disp);
      v_usado := v_usado || jsonb_build_object(r.lote_id::text, coalesce((v_usado ->> r.lote_id::text)::integer, 0) + v_toma);
      v_c := costo_aviso_unidad(r.costo_unidad, v_prod.precio_caja, v_prod.precio_unidad, v_prod.unidades_por_caja, v_prod.iva);
      if v_c is not null then v_und_c := v_und_c + v_toma; v_costo := v_costo + v_toma * v_c; end if;
      v_falta := v_falta - v_toma;
    end loop;
    if v_und_c = 0 then continue; end if;
    v_ing_c := v_ing * v_und_c / v_unid;
    v_perdida := v_costo - v_ing_c;
    if v_perdida < 1 then continue; end if;
    v_npres := v_und_c::numeric / v_upp;
    v_fila := jsonb_build_object('i', i, 'producto_id', v_prod.id, 'bajo_costo', true);
    if v_ger then
      v_fila := v_fila || jsonb_build_object(
        'perdida_unidad', round(v_perdida / v_npres, 0),
        'costo_unidad', round(v_costo / v_npres, 0),                                                   -- sin IVA (responsable) o con el IVA pagado
        'costo_con_iva', round(v_costo / v_npres * case when v_resp then 1 + v_prod.iva / 100 else 1 end, 0), -- lo mínimo a cobrar
        'cobrado_unidad', round(v_ing_c / v_npres, 0),                                                 -- sin IVA (responsable)
        'responsable_iva', v_resp, 'iva', v_prod.iva);
    end if;
    v_sal := v_sal || jsonb_build_array(v_fila);
  end loop;
  return jsonb_build_object('lineas', v_sal);
end $$;
revoke all on function revisar_costo_venta(jsonb) from public, anon;
grant execute on function revisar_costo_venta(jsonb) to authenticated;

-- Candado: lo revisa la base con las líneas ya insertadas (los lotes que de verdad se descontaron).
create or replace function venta_bajo_costo_revisar() returns trigger
language plpgsql security definer set search_path = public set jit = off as $$
declare
  v_resp boolean; v_rol text; v_lineas jsonb; v_nombres text;
  v_conf text := coalesce(current_setting('regenta.bajo_costo', true), '');
  v_sin boolean := nullif(current_setting('regenta.venta_creado', true), '') is not null or new.creado <> now();
begin
  if new.origen is not null then return null; end if;  -- historial migrado (Alegra)
  select coalesce(e.responsable_iva, true) into v_resp from empresas e where e.id = new.empresa_id;
  select jsonb_agg(jsonb_build_object('producto', x.nombre, 'presentacion', x.presentacion, 'perdida', round(x.costo - x.ingreso, 0),
                                      'por_unidad', round((x.costo - x.ingreso) / (x.und_c::numeric / x.upp), 0)) order by x.nombre),
         string_agg(x.nombre, ', ' order by x.nombre)
    into v_lineas, v_nombres
  from (
    select p.nombre, vl.presentacion, case when vl.presentacion = 'caja' then greatest(p.unidades_por_caja, 1) else 1 end upp,
           sum(vl.unidades) filter (where k.c is not null) und_c,
           coalesce(sum(vl.unidades * k.c), 0) costo,
           coalesce(sum(case when v_resp then vl.base else vl.total end) filter (where k.c is not null), 0) ingreso
    from venta_lineas vl
    join productos p on p.id = vl.producto_id
    left join lote_costos lc on lc.lote_id = vl.lote_id
    cross join lateral (select costo_aviso_unidad(lc.costo_unidad, p.precio_caja, p.precio_unidad, p.unidades_por_caja, p.iva) c) k
    where vl.venta_id = new.id
    group by vl.producto_id, p.nombre, vl.presentacion, p.unidades_por_caja
  ) x
  where x.und_c > 0 and x.costo - x.ingreso >= 1;
  if v_lineas is null then return null; end if;
  select m.rol into v_rol from miembros m where m.empresa_id = new.empresa_id and m.user_id = new.usuario_id;
  if not v_sin then
    if coalesce(v_rol, '') not in ('dueno', 'admin') then
      raise exception 'Hay productos por debajo del costo (%): corrige el precio o el descuento, o pide al dueño o al administrador que hagan la venta', v_nombres using errcode = '42501';
    end if;
    if v_conf = '0' then
      raise exception 'Vendes por debajo del costo (%): revisa el precio o confirma a propósito la venta bajo costo', v_nombres using errcode = 'P0001';
    end if;
  end if;
  insert into auditoria (empresa_id, usuario_id, accion, entidad, entidad_id, datos)
  values (new.empresa_id, new.usuario_id, 'venta_bajo_costo', 'ventas', new.id::text,
          jsonb_build_object('numero', new.prefijo || new.numero, 'total', new.total, 'lineas', v_lineas,
                             'confirmado', case when v_conf = '1' then true when v_conf = '0' then false end,
                             'sin_conexion', v_sin, 'rol', v_rol));
  return null;
end $$;
revoke all on function venta_bajo_costo_revisar() from public, anon, authenticated;
revoke all on function costo_aviso_unidad(numeric, numeric, numeric, integer, numeric) from public, anon;
grant execute on function costo_aviso_unidad(numeric, numeric, numeric, integer, numeric) to authenticated;

drop trigger if exists ventas_bajo_costo on ventas;
create trigger ventas_bajo_costo after insert on ventas for each row execute function venta_bajo_costo_revisar();

insert into regenta_migraciones (nombre) values ('063_venta_bajo_costo.sql') on conflict do nothing;
commit;
