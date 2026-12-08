#!/usr/bin/env bash
# Restaura una copia de seguridad cifrada (de scripts/copia-seguridad.sh) en una base de datos VACÍA.
# Uso: BACKUP_PASSPHRASE=… bash scripts/restaurar-copia.sh <archivo.dump.gpg> <url-de-la-base-vacía>
# Nunca contra producción: primero se restaura aparte, se revisa y luego se decide qué se recupera.
set -euo pipefail
ARCHIVO="${1:?archivo .dump.gpg}"; DESTINO="${2:?url de la base vacía}"; : "${BACKUP_PASSPHRASE:?}"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
gpg --batch --yes --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" --decrypt --output "$TMP/db.dump" "$ARCHIVO"
psql "$DESTINO" -v ON_ERROR_STOP=1 -q <<'SQL'
drop schema if exists public cascade;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create or replace function auth.role() returns text language sql stable as $$ select null::text $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select null::jsonb $$;
create schema if not exists extensions;
SQL
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$DESTINO" "$TMP/db.dump"
psql "$DESTINO" -tAc "select tablename from pg_tables where schemaname = 'public' order by 1" | while read -r t; do
  printf '%s\t%s\n' "$t" "$(psql "$DESTINO" -tAc "select count(*) from public.\"$t\"")"
done
echo "Restaurada en la base indicada. Compárala con producción antes de recuperar nada."
