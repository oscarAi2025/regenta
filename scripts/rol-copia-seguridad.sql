-- Rol de SOLO LECTURA para la copia de seguridad diaria (.github/workflows/copia-seguridad.yml).
-- Se ejecuta una vez en Supabase → SQL Editor, cambiando CAMBIA_ESTA_CLAVE por una contraseña inventada (20+ caracteres,
-- sin comillas simples). Esa misma contraseña va en el secreto BACKUP_DATABASE_PASSWORD de GitHub.
-- Volver a ejecutarlo con otra contraseña la cambia. No toca la contraseña de «postgres» ni la app.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'copia_seguridad') then
    create role copia_seguridad login bypassrls password 'CAMBIA_ESTA_CLAVE';
  else
    alter role copia_seguridad login bypassrls password 'CAMBIA_ESTA_CLAVE';
  end if;
end $$;
grant usage on schema public to copia_seguridad;
grant select on all tables in schema public to copia_seguridad;
grant select on all sequences in schema public to copia_seguridad;
alter default privileges in schema public grant select on tables to copia_seguridad;
alter default privileges in schema public grant select on sequences to copia_seguridad;
