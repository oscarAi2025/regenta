#!/usr/bin/env bash
# Copia de seguridad independiente (08/12/2026, decisión de Oscar: «los datos de los clientes siempre debemos tenerlos»).
# Cada noche (GitHub Actions, .github/workflows/copia-seguridad.yml):
#   1. pg_dump del esquema public de producción (todos los datos de los clientes).
#   2. PRUEBA DE RESTAURACIÓN: se restaura en una base vacía y se comparan las filas de cada tabla con producción.
#      Una copia que no restaura o no cuadra es un FALLO (el workflow se pone en rojo y GitHub avisa por correo).
#   3. Cifrado AES-256 (gpg simétrico, frase en BACKUP_PASSPHRASE) y subida a Cloudflare R2:
#      <producto>/diario/AAAA-MM-DD.dump.gpg (se guardan 30), el día 1 también <producto>/mensual/AAAA-MM.dump.gpg (24) y una anual
#      <producto>/anual/AAAA.dump.gpg que no se borra nunca.
#   4. Con COPIAR_ARCHIVOS=1 (Staggio): copia en R2 cada archivo de cliente alojado en fal (fotos, vídeos, resultados),
#      de forma incremental, en <producto>/archivos/<sha256>; el índice url→archivo está en <producto>/archivos/indice.tsv.
# Restaurar: ver tasks/copias-de-seguridad.md.
# Variables: PRODUCTO, BACKUP_DATABASE_URL, BACKUP_PASSPHRASE, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
# R2_BUCKET, PRUEBA_DATABASE_URL (base vacía para la prueba de restauración), COPIAR_ARCHIVOS (opcional).
set -euo pipefail

: "${PRODUCTO:?}" "${BACKUP_DATABASE_URL:?}" "${BACKUP_PASSPHRASE:?}" "${R2_ACCOUNT_ID:?}" "${R2_ACCESS_KEY_ID:?}"
: "${R2_SECRET_ACCESS_KEY:?}" "${R2_BUCKET:?}" "${PRUEBA_DATABASE_URL:?}"
# Las claves pegadas a mano en GitHub pueden llevar un salto de línea o espacios al final: se quitan.
R2_ACCESS_KEY_ID="$(printf %s "$R2_ACCESS_KEY_ID" | tr -d '[:space:]')"
R2_SECRET_ACCESS_KEY="$(printf %s "$R2_SECRET_ACCESS_KEY" | tr -d '[:space:]')"
export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" AWS_DEFAULT_REGION=auto
R2="aws s3 --endpoint-url https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
DESTINO="s3://${R2_BUCKET}/${PRODUCTO}"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
HOY=$(date -u +%F); MES=$(date -u +%Y-%m)

echo "== 1. Volcado de producción (${PRODUCTO})"
pg_dump --format=custom --no-owner --no-privileges --schema=public --file="$TMP/db.dump" "$BACKUP_DATABASE_URL"
CONTEO='select string_agg(format($$%s=%s$$, t, (xpath($$/row/c/text()$$, query_to_xml(format($$select count(*) as c from public.%I$$, t), false, true, $$$$)))[1]::text), $$ $$ order by t) from (select tablename t from pg_tables where schemaname = $$public$$) x'
psql "$BACKUP_DATABASE_URL" -tAc "$CONTEO" > "$TMP/filas-produccion.txt"
echo "   $(wc -c < "$TMP/db.dump") bytes · $(wc -w < "$TMP/filas-produccion.txt") tablas"

echo "== 2. Prueba de restauración en una base vacía"
# Supabase: las políticas RLS nombran estos roles y auth.uid(); en una base limpia se crean de mentira para restaurar.
psql "$PRUEBA_DATABASE_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
drop schema if exists public cascade; -- la base de prueba es desechable: el volcado trae su propio CREATE SCHEMA public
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
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$PRUEBA_DATABASE_URL" "$TMP/db.dump"
psql "$PRUEBA_DATABASE_URL" -tAc "$CONTEO" > "$TMP/filas-restauradas.txt"
if ! diff -q "$TMP/filas-produccion.txt" "$TMP/filas-restauradas.txt" > /dev/null; then
  # Entre el volcado y el conteo pueden entrar filas nuevas en producción: se acepta solo que la restaurada tenga
  # las mismas tablas y no MÁS filas que producción, y nunca una tabla con datos en producción vacía en la copia.
  python3 - "$TMP/filas-produccion.txt" "$TMP/filas-restauradas.txt" <<'PY'
import sys
leer = lambda f: dict(x.split("=") for x in open(f).read().split())
p, r = leer(sys.argv[1]), leer(sys.argv[2])
malas = [t for t in p if t not in r or int(r[t]) > int(p[t]) or (int(p[t]) > 0 and int(r[t]) == 0)]
if set(r) - set(p) or malas:
    sys.exit(f"La copia no cuadra con producción: {malas or sorted(set(r) - set(p))}")
print("   diferencias menores por filas nuevas durante el volcado: aceptadas")
PY
fi
echo "   restauración correcta: $(wc -w < "$TMP/filas-restauradas.txt") tablas con sus filas"

echo "== 3. Cifrado y subida a R2"
gpg --batch --yes --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" --symmetric --cipher-algo AES256 \
  --output "$TMP/db.dump.gpg" "$TMP/db.dump"
$R2 cp "$TMP/db.dump.gpg" "$DESTINO/diario/$HOY.dump.gpg" --only-show-errors
$R2 cp "$TMP/filas-produccion.txt" "$DESTINO/diario/$HOY.filas.txt" --only-show-errors
if [ "$(date -u +%d)" = "01" ] || ! $R2 ls "$DESTINO/mensual/$MES.dump.gpg" > /dev/null 2>&1; then
  $R2 cp "$TMP/db.dump.gpg" "$DESTINO/mensual/$MES.dump.gpg" --only-show-errors
fi
# Copia anual (la primera del año): no se borra nunca. Las facturas y documentos DIAN de los clientes se conservan mientras
# sus declaraciones no estén en firme, que puede ser más de 5 años (Oficio DIAN 19132 de 2026).
if ! $R2 ls "$DESTINO/anual/$(date -u +%Y).dump.gpg" > /dev/null 2>&1; then
  $R2 cp "$TMP/db.dump.gpg" "$DESTINO/anual/$(date -u +%Y).dump.gpg" --only-show-errors
fi
# Retención: 30 diarias y 24 mensuales (las más antiguas se borran); las anuales, todas.
podar() { # $1 = carpeta, $2 = cuántas copias guardar
  $R2 ls "$DESTINO/$1/" | awk '{print $4}' | grep '\.dump\.gpg$' | sort | head -n -"$2" | while read -r f; do
    $R2 rm "$DESTINO/$1/$f" --only-show-errors; $R2 rm "$DESTINO/$1/${f%.dump.gpg}.filas.txt" --only-show-errors || true
  done
}
podar diario 30; podar mensual 24
echo "   subida: $DESTINO/diario/$HOY.dump.gpg"

if [ "${COPIAR_ARCHIVOS:-0}" = "1" ]; then
  echo "== 4. Archivos de los clientes (fal → R2, incremental)"
  pg_restore --file=- "$TMP/db.dump" | grep -oE 'https://[A-Za-z0-9.-]*(fal\.media|fal\.ai|fal\.run)/[^][[:space:]"'"'"'\\<>{}|^`,)]+' | sort -u > "$TMP/urls.txt" || true
  $R2 cp "$DESTINO/archivos/indice.tsv" "$TMP/indice.tsv" --only-show-errors 2>/dev/null || : > "$TMP/indice.tsv"
  cut -f2 "$TMP/indice.tsv" | sort -u > "$TMP/ya.txt"
  comm -23 "$TMP/urls.txt" "$TMP/ya.txt" > "$TMP/nuevas.txt"
  echo "   $(wc -l < "$TMP/urls.txt") archivos referenciados · $(wc -l < "$TMP/nuevas.txt") nuevos"
  fallidos=0
  while read -r url; do
    h=$(printf '%s' "$url" | sha256sum | cut -c1-64)
    if curl -fsSL --retry 3 --max-time 600 -o "$TMP/archivo" "$url"; then
      $R2 cp "$TMP/archivo" "$DESTINO/archivos/$h" --only-show-errors && printf '%s\t%s\t%s\n' "$h" "$url" "$HOY" >> "$TMP/indice.tsv"
    else
      fallidos=$((fallidos + 1)); echo "   ⚠ no se pudo descargar: $url"
    fi
  done < "$TMP/nuevas.txt"
  $R2 cp "$TMP/indice.tsv" "$DESTINO/archivos/indice.tsv" --only-show-errors
  echo "   índice: $(wc -l < "$TMP/indice.tsv") archivos copiados en total"
  # Un archivo que fal ya no sirve no se puede recuperar: se avisa (workflow en rojo) para revisarlo a mano.
  [ "$fallidos" -eq 0 ] || { echo "::error::$fallidos archivos de clientes no se pudieron copiar"; exit 1; }
fi
echo "== Copia de ${PRODUCTO} terminada y verificada (${HOY})"
