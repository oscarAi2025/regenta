-- Pegar en Supabase → SQL Editor → Run. Una sola transacción: si algo falla, no cambia nada.
-- 062: margen objetivo del no responsable de IVA (sin IVA encima). Solo reemplaza una función de cálculo; no toca datos.
begin;
-- 062 · Margen objetivo de quien NO es responsable de IVA (15/12/2026).
-- El no responsable no cobra IVA (E.T. art. 437 par. 3) y el IVA que paga al comprar es más costo (art. 488; la 042 ya
-- guarda su costo con IVA). El cambio masivo de precios sumaba el 19 % encima del precio con margen y calculaba el margen
-- quitando un IVA que el precio no lleva: a un no responsable le inflaba el precio y le mostraba un margen falso.
-- Ahora la tarifa que cuenta para el precio de venta es la de la empresa: la del producto si es responsable, 0 si no.
-- Solo cambia la función de cálculo (misma firma y mismas columnas). No toca datos.
create or replace function calcular_cambio_precios(p_emp uuid, p_filtro jsonb, p_regla jsonb, p_redondeo integer, p_excluir uuid[])
returns table(producto_id uuid, nombre text, laboratorio text, iva numeric, upc integer, caja_antes numeric, unidad_antes numeric,
  caja_despues numeric, unidad_despues numeric, costo numeric, heredado boolean, margen_antes numeric, margen_despues numeric, omitido text, aplica boolean)
language plpgsql stable set search_path = public set jit = off as $function$
declare
  v_tipo text := p_filtro ->> 'tipo'; v_val text := p_filtro ->> 'valor';
  v_regla text := p_regla ->> 'tipo'; v_x numeric := (p_regla ->> 'valor')::numeric; r numeric := p_redondeo;
  v_ids uuid[];
  v_resp boolean := coalesce((select e.responsable_iva from empresas e where e.id = p_emp), true);
begin
  if v_tipo = 'productos' then
    select coalesce(array_agg(e::uuid), '{}') into v_ids from jsonb_array_elements_text(coalesce(p_filtro -> 'valor', '[]')) e;
  end if;
  return query
  with base as (
    -- iva = tarifa con la que se vende: la del producto para el responsable, 0 para el no responsable.
    select p.id, p.nombre, p.laboratorio, case when v_resp then p.iva else 0::numeric end iva, p.unidades_por_caja upc,
           p.precio_caja ca, p.precio_unidad ua, uc.costo, coalesce(uc.heredado, false) heredado
    from productos p
    left join lateral ultimo_costo(p.id) uc on true
    where p.empresa_id = p_emp and p.activo
      and not (p.id = any (coalesce(p_excluir, '{}')))
      and case v_tipo
        when 'laboratorio' then lower(trim(p.laboratorio)) = lower(trim(v_val))
        when 'categoria' then lower(trim(p.categoria)) = lower(trim(v_val))
        when 'iva' then p.iva = v_val::numeric
        when 'proveedor' then p.id in (select cl.producto_id from compra_lineas cl join compras c on c.id = cl.compra_id
                                       where c.empresa_id = p_emp and c.proveedor_id = v_val::uuid and c.estado <> 'anulada')
        when 'productos' then p.id = any (v_ids)
        else false end
  ), bruto as (
    select b.*,
      case when v_regla = 'porcentaje' then case when b.ca > 0 then b.ca * (1 + v_x / 100) end
           when b.costo is not null and b.costo > 0 then b.costo * b.upc / (1 - v_x / 100) * (1 + b.iva / 100) end cb
    from base b
  ), nuevo as (
    select x.*,
      case when x.cb is not null then ceil(x.cb / r) * r end cn,
      case when x.cb is null or x.ua is null then null
           when x.ca > 0 then least(ceil(x.ua * x.cb / x.ca / r) * r, ceil(x.cb / r) * r)
           else least(ceil(x.cb / x.upc / r) * r, ceil(x.cb / r) * r) end un
    from bruto x
  )
  select n.id, n.nombre, n.laboratorio, n.iva, n.upc, n.ca, n.ua,
         coalesce(n.cn, n.ca), case when n.cn is null then n.ua else n.un end,
         round(n.costo, 4), n.heredado,
         case when n.costo is not null and n.ca > 0 then round((n.ca / (1 + n.iva / 100) - n.costo * n.upc) / (n.ca / (1 + n.iva / 100)) * 100, 1) end,
         case when n.costo is not null and coalesce(n.cn, n.ca) > 0 then round((coalesce(n.cn, n.ca) / (1 + n.iva / 100) - n.costo * n.upc) / (coalesce(n.cn, n.ca) / (1 + n.iva / 100)) * 100, 1) end,
         case when n.cn is null and v_regla = 'margen' then 'Sin costo registrado'
              when n.cn is null then 'Sin precio de venta'
              when n.cn = n.ca and n.un is not distinct from n.ua then 'Queda igual' end,
         n.cn is not null and (n.cn <> n.ca or n.un is distinct from n.ua)
  from nuevo n
  order by n.nombre, n.id;
end $function$;

insert into regenta_migraciones (nombre) values ('062_margen_no_responsable.sql') on conflict do nothing;
commit;
