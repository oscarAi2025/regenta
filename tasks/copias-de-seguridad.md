# Copias de seguridad de los datos de los clientes

Decisión de Oscar (08/12/2026): los datos de los clientes (ventas, facturas, inventario, trabajos) **siempre** tienen que
poder recuperarse. Hay dos capas:

1. **Supabase (plan Pro):** copia física diaria de cada proyecto, 7–8 días, restaurable desde Database → Backups.
   No incluye archivos de Storage y vive en el mismo proveedor.
2. **Copia independiente (esta):** cada noche, `.github/workflows/copia-seguridad.yml` ejecuta
   `scripts/copia-seguridad.sh`: volcado del esquema `public` → **prueba de restauración** en una base vacía con
   comparación de filas tabla por tabla → cifrado AES-256 → Cloudflare R2. 30 copias diarias + 24 mensuales + **una anual que no se borra nunca** (las facturas y documentos DIAN se
   conservan mientras las declaraciones no estén en firme: puede pasar de 5 años, Oficio DIAN 19132 de 2026).
   Staggio además copia cada archivo de cliente que está en fal (fotos, vídeos, resultados) en `staggio/archivos/`.
   Si algo falla (no restaura, no cuadra, un archivo no se pudo copiar) el workflow queda en rojo y GitHub avisa por correo.

El ID de la cuenta de Cloudflare (35c02a2f…) y el bucket (`copias-clientes`) van en el propio workflow: no son secretos.

## Secretos del repositorio (GitHub → Settings → Secrets and variables → Actions)

Los pega Oscar; nunca se escriben en el código ni en el chat.

| Secreto | Qué es |
|---|---|
| `BACKUP_DATABASE_PASSWORD` | Contraseña del rol de solo lectura `copia_seguridad` (se crea con `scripts/rol-copia-seguridad.sql` en el SQL Editor de Supabase; la de `postgres` está en Netlify como secreto y no se puede leer, y no se toca). La dirección del Session pooler va escrita en el workflow porque no es secreta. |
| `BACKUP_PASSPHRASE` | Frase larga para cifrar. **Guardarla en un sitio seguro fuera de GitHub**: sin ella las copias no se abren. |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | Token de API de R2 con permiso de lectura y escritura **solo en el bucket de copias**. |

## Recuperar datos (emergencia)

1. Descargar la copia de R2: `regenta/diario/AAAA-MM-DD.dump.gpg` (o `mensual/AAAA-MM.dump.gpg`).
2. Crear una base **vacía** aparte (nunca restaurar encima de producción).
3. `BACKUP_PASSPHRASE=… bash scripts/restaurar-copia.sh archivo.dump.gpg "postgres://…/base_vacia"`
   → descifra, restaura y lista las filas de cada tabla.
4. Comparar con producción y recuperar solo lo necesario (p. ej. las filas de una empresa con `empresa_id`).
5. Staggio, archivos: `staggio/archivos/indice.tsv` relaciona cada URL original de fal con su copia
   `staggio/archivos/<sha256>`.

Probado el 08/12/2026 en local: copia, restauración exacta (600 productos, 1.293 ventas, 1.472 lotes idénticos),
frase incorrecta rechazada, poda a 30 copias, archivos incrementales y alarma si un archivo no se puede descargar.
