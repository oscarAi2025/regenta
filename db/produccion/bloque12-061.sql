-- Pegar en Supabase → SQL Editor → Run. Una sola transacción: si algo falla, no cambia nada.
-- 061: prueba gratis de 14 días con la propia droguería. Aditiva: una columna nueva (vacía en todas las droguerías). No toca datos.
begin;
alter table empresas add column if not exists prueba_hasta date;
insert into regenta_migraciones (nombre) values ('061_prueba_gratis.sql') on conflict do nothing;
commit;
