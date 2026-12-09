-- Rol de SOLO LECTURA para la copia de seguridad diaria (.github/workflows/copia-seguridad.yml).
-- Supabase → SQL Editor: cambia CAMBIA_ESTA_CLAVE (una sola vez, abajo) por una contraseña inventada de 20+ caracteres
-- y pulsa Run. Esa misma contraseña va en el secreto BACKUP_DATABASE_PASSWORD de GitHub.
-- Volver a ejecutarlo con otra contraseña la cambia. No toca la contraseña de «postgres» ni la app.
do $$
declare
  clave text := 'CAMBIA_ESTA_CLAVE';
begin
  if clave = 'CAMBIA_ESTA_CLAVE' or length(clave) < 20 then
    raise exception 'Pon una contraseña inventada de 20 caracteres o más en lugar de CAMBIA_ESTA_CLAVE';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'copia_seguridad') then
    execute format('create role copia_seguridad login bypassrls password %L', clave);
  else
    execute format('alter role copia_seguridad login bypassrls password %L', clave);
  end if;
end $$;
grant usage on schema public to copia_seguridad;
grant select on all tables in schema public to copia_seguridad;
grant select on all sequences in schema public to copia_seguridad;
alter default privileges in schema public grant select on tables to copia_seguridad;
alter default privileges in schema public grant select on sequences to copia_seguridad;
select 'Rol copia_seguridad listo' as resultado;
