# Lecciones Regenta

- (1/11/2026) Postgres devuelve los date como Date de JS y al serializar se corren de día por la zona horaria: en las API, castear a ::text las fechas que viajan al navegador.
- (1/11/2026) Un proceso lanzado con pg_ctl/& desde la shell muere al terminar la orden: el Postgres y el servidor de pruebas se lanzan como tarea en segundo plano.
- (1/11/2026) GRAVE, encontrado al sembrar un lote vencido: registrar_venta tomaba por FEFO también lotes vencidos (el vencido es «el que vence antes»). Regla: toda consulta de existencias vendibles filtra `vence is null or vence >= current_date`; hay prueba de base de datos que lo exige.
- (1/11/2026) Antes de afirmar en la web «único/primero» se investiga la competencia con fuentes: «única con IA» era falso (Más Control «Conti IA», Farmatízate con pedido sugerido). Lo que sí se sostiene se dice con precisión.
- (1/11/2026) Al cambiar la siembra, las pruebas que asumían «exactamente 2 lotes» se rompieron: las pruebas comparan los mismos lotes por id, no por posición.
- (1/11/2026) pg devuelve bigint como texto: un id bigint que viaja al navegador y vuelve a una API con z.number() falla. Castear a ::int en la consulta (si cabe) o usar z.coerce en la API.
- (1/11/2026) `x not in (...)` con x NULL es NULL y el IF no salta: en controles de permiso usar `coalesce(rol_en(..), '') not in (...)`. La revisión independiente lo encontró: la anulación entre empresas era posible.
- (1/11/2026) Un GET que crea sesión es CSRF de inicio de sesión: las entradas a la demo son POST con verificación de Origin y nunca reemplazan una sesión real.
- (1/11/2026) `current_date` depende de la zona del servidor de base de datos (Supabase = UTC): fijar America/Bogota en la base y en la conexión.
- (1/11/2026) En plpgsql, un alias de SQL con el mismo nombre que una variable (ln) es «ambiguo»: usar alias distintos en las consultas dentro de funciones.
- (1/11/2026) pg.Pool sin `pool.on("error")` tumba el proceso cuando la base cierra conexiones inactivas (lo vimos al reiniciar la base con el servidor arriba). Siempre registrar el manejador.
- (1/11/2026) Oscar pidió logos de la DIAN y de superintendencias como respaldo: no se ponen logos de entidades sin aval (sería dar a entender una certificación que no existe). Se usa texto con la norma que se cumple, el respaldo real (empresa, NIT) y la aclaración de que no hay aval.

## 1/11/2026 · «Debe quedar claro que es facturación, y para distribuidoras»
- La categoría va primero: si el producto es un software de facturación, el H1, el título, la cabecera y el pie lo dicen con esas palabras. Los beneficios (IA, vencidos) van después, nunca en lugar de la categoría.
- Antes de anunciar un público nuevo (distribuidoras), verificar que el producto lo atiende de verdad. Si faltaba (factura con cliente en la caja, crédito, cartera), se construye primero; lo que aún no existe (listas por cliente, cupos, preventa) se dice en la página.
- Pruebas de navegador que se repiten sobre la misma base deben elegir datos con margen (productos con existencias de sobra), no «el primero de la lista».

## 1/11/2026 · «Proveedor tecnológico autorizado por la DIAN»
- Una frase de confianza también es una afirmación verificable: antes de publicar «autorizado por», buscar la fuente (web del proveedor y listado oficial de la DIAN). MATIAS se declara «software propio», no proveedor tecnológico.
- Logos de entidades del Estado: no, aunque el proveedor tenga habilitación; sellos en texto con la norma que se cumple.
- Pruebas de pagos: verificar la firma contra el ejemplo oficial de la pasarela, no solo contra el propio código.

## 1/11/2026 · Auditoría total
- Tailwind 3 no aplica opacidad (bg-x/95) a colores definidos como var(--x): definir los tokens como rgb(var(--x-rgb) / <alpha-value>).
- Funciones SQL con estimaciones de filas altas disparan el JIT de Postgres (segundos de compilación): set jit = off en la función.
- Repartir un total entre lotes redondeando cada parte deja centavos sueltos: calcular el total una vez y dar el resto al último.
- Un sello «El más elegido» sin clientes es una afirmación falsa: usar «Recomendado».

## 1/11/2026 · Consola
- `order by (col = $x) desc` pone primero los NULL (desc = nulls first): usar coalesce(col = $x, false).
- En consultas con join, calificar columnas comunes (estado existe en empresas y documentos_dian).
- Next agrega un elemento con role=alert (anunciador de rutas): en pruebas, buscar alertas dentro del formulario.

## 1/11/2026 · Auditoría adversarial de la consola
- Una sesión firmada que no se vuelve a comprobar en la base sobrevive a suspensiones y cambios de contraseña: toda sesión se valida contra la base en cada petición (empresa activa, miembro activo, versión de contraseña).
- Las acciones de soporte («entrar como») deben llevar su propia marca y caducidad, no depender de otra cookie.
- Un webhook firmado solo avisa: la verdad se consulta en la API del proveedor (referencia y monto pueden no estar firmados).
- Los límites de intentos en memoria no sirven en serverless y las cabeceras de IP las puede escribir el cliente: contar solo fallos, en la base, y creer solo la cabecera de la plataforma.
- Las rutas que reciben un id deben filtrar por la empresa de la sesión aunque RLS ya proteja.

## QR de pago (2 nov 2026)
- Antes de pedirle a Oscar un dato o archivo (QR, llaves, cuentas), buscarlo en los otros repositorios de /home/claude: el QR Bre-B
  y la llave de IA DEV ya estaban en justicia-activa (`src/data/pagos.ts`, `public/img/pagos/qr-iadev.png`). Pedirlo de nuevo lo molesta.

## Despliegue Supabase/Netlify (2 nov 2026)
- Probar las migraciones como en Supabase, no como superusuario: `tests/supabase-local.sql` crea un dueño sin superusuario,
  `auth` ajeno, `pgcrypto` en `extensions` y los permisos por defecto de Supabase. Ahí salieron dos cosas que la base
  local normal escondía: `session_replication_role` necesita superusuario (la demo quedaba toda con fecha de hoy) y
  Supabase da a `anon` acceso a todas las tablas y funciones nuevas (migración 016 lo deja exacto).
- Nunca correr `next dev` en la misma carpeta que un `next start`: dev pisa `.next` y el servidor de producción se rompe.
- Error React 418 intermitente (1-2 %) en pantallas largas del panel: el JS en caché arrancaba la hidratación antes de
  que llegara todo el HTML. Un `loading.tsx` en el grupo (app) da el límite de Suspense y lo eliminó (0 de 400).
  Medirlo con muchas visitas: una sola corrida verde no prueba nada en errores intermitentes.
- Los límites por IP solo deben contar solicitudes válidas; si no, un usuario que corrige un dato queda bloqueado.
- Instalar en Supabase sin contraseña ni terminal: generar SQL (scripts/sql-supabase.mjs) y correrlo en el editor SQL
  desde Claude in Chrome (el texto se trae de raw.githubusercontent y se pone en Monaco). El JSON de los datos debe salir
  como texto de Postgres (json_agg::text), no pasar por JavaScript: JS quita la escala de los números (81850.00 → 81850).
  `alter table … enable trigger` falla con "pending trigger events" si hay FK diferidas: `set constraints all immediate` antes.
  Comprobar con huella md5 por tabla (timezone UTC, collate "C") contra la copia local, no solo con conteos.
- La pantalla de crear proyecto de Supabase: la lista de regiones se mueve al hacer scroll; confirmar con captura la región elegida.

## Netlify con plan de créditos (02/11/2026)
- En el plan por créditos cada build gasta créditos del EQUIPO. El equipo FARMAGENERICOS COLOMBIA tenía 42 créditos y
  4 builds seguidos (incluido uno disparado solo por subir tsconfig.tsbuildinfo) agotaron el límite: Netlify pausó
  TODOS los proyectos del equipo, no solo Regenta.
- Regla: antes de desplegar, mirar los créditos que quedan. No hacer push a main por archivos sin efecto
  (tsbuildinfo) mientras Netlify construye desde main. Probar todo lo posible antes del despliegue para hacer uno solo.
- Probar la conexión (contraseña, CA) antes de gastar un build: un error de DATABASE_URL se ve en el registro de la
  función sin volver a construir.

## Redirecciones en Netlify (02/11/2026)
- En las funciones de Netlify `req.url` trae el host interno del despliegue (`main--sitio.netlify.app`). Un
  `NextResponse.redirect(new URL(ruta, req.url))` manda al visitante a ese otro host, sin la cookie recién creada:
  el botón «Probar la demo» no entraba. Usar redirecciones relativas (`Location: /ruta`) o `REGENTA_URL`, nunca req.url.
- Una auditoría con fetch ve los `redirect()` de Next como 200 + `<meta http-equiv="refresh">`: no es fallo si la
  página solo trae el marco sin datos.

## MATIAS (02/11/2026)
- La documentación de MATIAS se lee mejor desde el navegador: /openapi.json y las páginas .md (docs.matias-api.com).
  `get_page_text` devuelve textos largos; `javascript_tool` corta la salida (~1 KB).
- En el API se usan los IDs de su base, no los códigos DIAN (type_document_id 20 = POS, 94 = NC POS; unidad = 70;
  NIT = 3, CC = 1). Consultar los catálogos (/identity-documents, /quantity-units) antes de suponer.
- `tax_exclusive_amount` es la base GRAVADA (0 si no hay IVA), no el subtotal.
- Probar el cuerpo en el sandbox antes de desplegar: no gasta documentos ni créditos de Netlify.

## Impresión (02/11/2026)
- La CSP tenía frame-ancestors 'none' y X-Frame-Options DENY en todo el sitio: un iframe propio (impresión silenciosa
  de la tirilla) queda bloqueado. Abrir solo la ruta que se enmarca (/tiquete) con frame-ancestors 'self'.
- El aviso de hidratación «caret-color» en las pruebas con `next dev` no sale con `next build && next start`: las e2e
  se validan contra el build de producción (REGENTA_DEMO=1 y las claves de prueba).
- Un texto de botón que contiene la palabra de otro botón («…tarjeta, Nequi…») rompe los selectores por nombre accesible
  (getByRole name hace coincidencia parcial). Nombres de botón cortos y únicos.

## 2026-11-02 · Demo sin embudo de venta
- Error: la demo era una app abierta sin ninguna estructura de venta; al salir mandaba a «Entrar». Oscar: «una demo abierta no vende».
- Regla: toda demo de un SaaS es un embudo. Barra fija con la oferta y «Contratar», recorrido guiado a los momentos «ajá», aviso tras cada acción clave, oferta (máx. 2 por visita) al completar / intención de salida / tiempo, y salida hacia una página de oferta, nunca al login.
- Regla: en marketing no se nombran otros programas: se dice «software POS genérico».
- Regla: avisos flotantes de la demo nunca encima de la zona de trabajo de la caja (taparon la venta y rompieron el flujo).

## 2026-11-02 · Candado de inmutabilidad olvidado
- Error: la migración 020 añadió ventas.devuelto pero el trigger venta_solo_anular solo permite cambiar «estado»: toda devolución habría fallado en producción. Lo destapó el e2e de la pantalla, no la migración.
- Regla: al añadir una columna mutable a una tabla con trigger de inmutabilidad, actualizar el trigger en la misma migración y probar la escritura de punta a punta antes de aplicar en producción.

## 2026-11-02 · Pruebas e2e con carreras de hidratación
- Error: escribir en la caja justo después de goto (antes de hidratar React) perdía teclas; y esperar '[role="option"]' encontraba la lista «Ofrécelos primero», no los resultados. Fallaban de vez en cuando.
- Regla: tras goto a una pantalla interactiva, esperar networkidle; y esperar el elemento exacto (aria-label="Resultados"), nunca un selector genérico que otra lista también cumple.

## 2026-11-02 · Auditoría: lo que se pasaba por alto
- Error: con numeración de prueba un cliente que paga podía «vender» documentos sin validez fiscal; Stripe aprobaba cualquier sesión firmada con la referencia; las renovaciones no extendían el periodo; una cuenta vencida nunca se suspendía; un pago con NIT ajeno se ligaba a otra droguería.
- Regla: todo webhook valida que el objeto es el que creamos (id, moneda, monto), no solo la firma. Todo SaaS necesita el ciclo completo: renovar → extender, fallar → avisar sin borrar lo pagado, vencer → gracia → suspender, pagar → reactivar.
- Regla: los límites anti-abuso que importan van en la base (las funciones serverless no comparten memoria).

## Velocidad (03/11/2026)
- Antes de optimizar consultas, medir el piso: si una página vacía tarda 1,3 s, el problema es la distancia servidor↔base (región), no el SQL. Servidor y base en la misma región.
- Políticas RLS con una función por fila (rol_en(empresa_id)) cuestan muchísimo aunque haya pocos datos: usar `empresa_id in (select mis_empresas())`, que se calcula una vez por consulta. Comparar resultados por rol antes y después.
- Medir justo después de resetear la base engaña: sin estadísticas (ANALYZE) los planes son malos. Repetir la medida con estadísticas.
- Cada ida a la base cuenta con la base lejos: juntar begin/set_config/set role en una sola consulta.

## Stripe (03/11/2026)
- El webhook de Regenta lee eventos «snapshot» (data.object). Al crear el destino en Workbench elegir **Snapshot**, no Thin (que es la recomendada por defecto).

## Revisión independiente (03/11/2026)
- Reutilizar una cuenta «por correo» al invitar es una puerta de toma de cuentas: nunca vincular desde el flujo del cliente una cuenta que ya pertenece a otra empresa o ya tiene contraseña, y nunca devolver en la respuesta un enlace de contraseña de alguien que ya la tiene.
- Si un documento se emite en «real» o «simulado» según SU numeración, la nota crédito puede salir simulada aunque el original sea real: la nota hereda el modo del original (guardia en la base).
- Un envío con timeout no es «no enviado»: tras un intento, anular debe producir nota crédito y enviar el original.
- Toda cola con estado «enviando» necesita recuperación por tiempo (correos igual que DIAN).
- Un fallo «intermitente» en las pruebas puede ser real: reproducirlo con registro de red antes de descartarlo (el abono se guardaba pero la pantalla no se refrescaba).
- Las rutas deben mirar el permiso antes que los datos: un rol sin permiso merece 403, no «falta un dato».

- Una vista con filtro por usuario (mis_empresas / auth.uid()) no sirve en procesos del servidor (sinRLS): ahí hay que consultar las tablas filtrando por empresa. El error salta solo cuando la conexión del pool tuvo antes claims de un usuario (cadena vacía → JSON inválido), así que puede pasar las pruebas una vez y fallar la siguiente.
- Al alterar un token en una prueba, garantizar que el valor cambia (sustituir el último carácter por uno distinto al que había).

- Un endpoint solo probado con «basura» (datos rotos) puede estar roto en el camino feliz: cargar numeración DIAN daba 500 siempre ($5 - 1 con tipos deducidos distintos). Cada acción de la consola necesita al menos una prueba con datos válidos.
- En SQL parametrizado, si un mismo parámetro se usa como valor de columna bigint y en una operación aritmética, castearlo explícito ($5::bigint).
- Al buscar texto en HTML renderizado por React, quitar los comentarios <!-- --> que separan trozos de texto.

## 06/11/2026 · Regenta IA caída en producción
- El asistente respondía siempre «no pudo responder» y el registro solo decía «El servicio de IA respondió 400»: la causa real (saldo de créditos de Anthropic agotado) no se veía. Regla: todo error de un servicio externo se registra con su código Y su mensaje, y la consola tiene un botón para probar cada servicio (MATIAS, correo, IA).
- Los mensajes al usuario no prometen acciones que el sistema no hace («ya avisamos al equipo» sin aviso real).

## 06/11/2026 · Bloque 1-A (ajustes, kardex, conteo físico)
- La emulación de celular de Playwright (isMobile) agranda el viewport de diseño cuando algo se sale (innerWidth pasó de 390 a 716): `scrollWidth - innerWidth` da 0 aunque la página desborde. Medir contra `screen.width` y buscar elementos que salen de la pantalla fuera de una tabla desplazable (tests/e2e/inventario-control.mjs, `desborde` y `cortados`). Ojo: «portada sin desborde» de gestion.mjs usa la medida vieja.
- `justify-items-start` en una grilla deja a cada hijo con su ancho de contenido: el acta se salía de la pantalla del celular. En pantallas del panel, `grid-cols-[minmax(0,1fr)]`.
- `router.refresh()` no re-renderizó en el build de producción al cerrar el conteo (ya había pasado en Cartera). Si la pantalla cambia de estado (abierto → cerrado), navegar con `location.assign`; y probar las e2e contra `next build && next start`.
- Una prueba de base de datos que confirma (commit) «dejar en cero lo no contado» sobre todo el inventario vació la demo y tumbó las demás pruebas: lo que una prueba guarda de verdad debe ser neutro (contar igual al sistema).
- `pkill -f "next start"` no detiene el servidor (el proceso pasa a llamarse `next-server`): detenerlo por su carpeta de trabajo o su puerto. `next start` exige REGENTA_SESSION_SECRET aunque sea local.
- La carpeta de capturas del scratchpad la comparten los hilos paralelos: cada frente escribe en su propia subcarpeta.
## 06/11/2026 · Frente B (cumplimiento)
- Con varios `next dev` en paralelo (un frente por puerto) el servidor de desarrollo se cerró solo al compilar todas las rutas del contrato de endpoints: las suites largas se corren contra `next build && next start`.
- El contrato de endpoints buscaba «fugas» con una expresión regular también dentro del ZIP binario: los bytes comprimidos formaron «Pg_» al azar. Los cuerpos binarios no se revisan como texto.
- La siembra cambia ventas.creado pero no documentos_dian.creado: la fecha de un tiquete o factura es la de su venta (la de la nota crédito, la suya). Las pantallas de documentos filtran por esa fecha, con d.creado como cota inferior para usar el índice.
- En componentes de cliente no usar toLocaleString para textos que se renderizan en el servidor (riesgo de diferencias de ICU e hidratación): formatos hechos a mano.
## 06/11/2026 · Control especial (frente C)
- En un trigger, `auth.uid()` falla («invalid input syntax for type json») si la conexión tuvo antes claims locales: tras la transacción `request.jwt.claims` queda en '' y no en NULL. En triggers que pueden correr desde procesos del servidor, comprobar `nullif(current_setting('request.jwt.claims', true), '')` antes de llamar a auth.uid().
- Para exigir algo «con la venta» sin tocar registrar_venta: función aparte en la misma transacción (que exige `ventas.creado = now()`, así no se completa a posteriori) + restricción diferida (`constraint trigger … initially deferred`) que lo comprueba al confirmar. En pruebas de base: `set constraints all immediate` para dispararla sin confirmar.
- Repetir una e2e muchas veces sobre la misma base agota las existencias de los productos que usa (caja.mjs con «acetaminofen forte mk»): antes de diagnosticar un fallo «nuevo», reiniciar la base y repetir.

## Navegación del cliente en pantallas de filtros (06/11/2026)
- Los enlaces que solo cambian los parámetros de la misma página (contadores, limpiar, paginación) a veces no terminaban la navegación del enrutador de Next. En pantallas de filtros: enlaces normales `<a>` (recarga completa), igual que el formulario GET.
- Tras guardar, la pantalla no debe depender de `router.refresh()` para mostrar lo guardado: la API devuelve los datos ya actualizados y el componente los aplica; el refresco queda solo para el resto de la pantalla.
- Pruebas e2e: nunca `isVisible()` justo después de `goto` en páginas con `loading.tsx` (el contenido llega por streaming); usar `waitFor`. Hacer clic y esperar la URL con `Promise.all`.
- La batería completa contra un solo servidor acumula el límite anti-abuso por IP en memoria: pagos va primero o con servidor recién arrancado.

## Varios equipos en paralelo sobre el mismo Postgres (06/11/2026)
- `scripts/db-reset.mjs` usa la base `regenta` por defecto: un reinicio sin DATABASE_URL borra la base de otro. Cada frente y el integrador usan su propia base (regenta_2a…, regenta_int) y pasan DATABASE_URL en la misma línea de cada comando.
- Si una suite falla con «terminating connection due to administrator command» o le faltan datos de la demo, primero sospechar de un reinicio ajeno, no del código.
- Detener solo el servidor propio (`fuser -k 4500/tcp`), nunca `pkill -f "next start"`: mataría los servidores de los demás frentes.

## 06/11/2026 · Frente 2-C (cuentas de clientes)
- Un `<span class="sr-only">` (posición absoluta) dentro de una tabla con `overflow-x-auto` se ubica respecto al primer ancestro posicionado, no al contenedor desplazable: en el celular ensanchaba la página (/clientes llegó a 766 px). Los contenedores desplazables de tablas llevan `relative`. La prueba `cortados` no lo ve (excluye lo que está dentro de un desplazable): mirar también `desborde`.
- `set constraints all immediate` en una prueba deja inmediatas las FK diferidas para el resto de la transacción: una venta posterior (líneas antes que la venta) falla por FK. Tras alterar triggers, volver con `set constraints all deferred`.
- `fetch().text()` quita el BOM: para comprobar el BOM de un CSV, leer los bytes (`arrayBuffer`).
- Con `loading.tsx`, `notFound()` llega por streaming con estado 200: las pruebas comprueban el contenido («404») y que no salga el dato ajeno, no el código HTTP.

## 06/11/2026 · Integración del Bloque 2
- Al resolver conflictos «uniendo ambos lados» en un archivo de pruebas, git puede quedarse con el cierre común (`});`) de un solo lado: la prueba anterior quedó sin cerrar. Tras resolver: `node --check` y contar las pruebas (base + las de cada frente) antes de seguir.
- Una copia del flujo de venta en otro módulo (cobrar pedidos) se queda atrás del original en cuanto otro frente lo cambia (motivo_credito): la lógica de venta vive en un solo módulo (src/lib/venta-servidor.ts). Los «pre-chequeos» en el navegador no reemplazan la regla del servidor.
- Cada tabla nueva con llave hacia empresas por un camino RESTRICT/NO ACTION (pagos_proveedor → movimientos_caja) rompe eliminar_empresa_prueba sin que ninguna prueba del frente lo note: cada bloque añade una prueba de base que llena TODAS sus tablas en la empresa B y la elimina.
- No poner `update` de datos en una migración para rellenar una columna nueva: crear la columna con el valor de las filas viejas (`default true`) y cambiar luego el default; no reescribe la tabla y no vuelve a marcar nada si la migración se repite.
- Los servidores simulados de las pruebas (IA, Wompi) toman su puerto de una variable: con puertos fijos dos hilos no pueden correr la batería a la vez.

## Navegaciones colgadas del enrutador de Next.js 15 (06/11/2026)
- Síntoma medido: clic en un enlace interno (sobre todo desde /inventario hacia /inventario/ajustes o /conteos) → la respuesta RSC llega entera (Resource Timing: ~5 KB en 30 ms) pero la dirección nunca cambia; hasta 5 de 20 clics. Esperar a que la página cargue no lo evita. No hay error en servidor ni consola. Es un problema conocido del App Router sin arreglo oficial.
- Solución: `src/components/GuardiaNavegacion.tsx` en el layout raíz. Tras un clic interno, si la respuesta de esa pantalla ya llegó (PerformanceObserver, petición iniciada después del clic) y en 2,5 s la dirección no cambió, carga la pantalla de forma normal. Si el servidor tarda, no actúa. Medido después: 0 de 120.
- Para reproducir: scratchpad nav3.mjs (clic + waitForURL en bucle, por origen y destino). Un fallo intermitente de navegación en e2e es un fallo real hasta demostrar lo contrario.
## 06/11/2026 · Frente 3-A (resultados, gastos, IVA, bitácora)
- `new Date("2026-13-01T12:00:00Z").toISOString()` LANZA (RangeError), no devuelve otra fecha: un validador de fechas que compara con toISOString sin mirar antes `isNaN(getTime())` tumbaba /reportes y su API con `?desde=2026-13-01` (500). Toda validación de fecha comprueba primero que la fecha existe; el contrato de endpoints debe probar un mes 13, no solo «x».
- La utilidad con `coalesce(costo, 0)` infla la ganancia: lo vendido de lotes sin costo se saca de la utilidad y se informa aparte; las devoluciones restan base y costo el día en que se hacen.
- registrar_venta solo cobra IVA si la droguería es responsable de IVA (la demo no lo es): una prueba de IVA por tarifa debe activar `responsable_iva` y dejarlo como estaba.
- resumen_turno exige ser miembro de la droguería: desde una prueba con la conexión del servidor da «Turno no encontrado»; llamarla como el dueño (claims + rol authenticated).
- Las migraciones NO llevan su `insert into regenta_migraciones` (lo hace db-reset y chocaría la llave): esa línea va solo en el SQL de producción (db/produccion).

## 06/11/2026 · Integración del Bloque 3
- React 418 intermitente fuera del panel (actas, tirillas, informes): Next manda los scripts con `async` en el `<head>` y el HTML de las páginas dinámicas llega por partes (`chunked`). Sin un límite de Suspense, con el JavaScript en caché React a veces empieza a hidratar antes de que el navegador termine de recibir el documento y encuentra un DOM incompleto (`#418 args[]=HTML`). Medido en bucle: 4 de 450 visitas (/tiquete/recepcion, /informes/temperatura, /control-especial/informe). Con `loading.tsx` en tiquete, informes y control-especial: 0 de 800. Regla: todo segmento con páginas dinámicas fuera de (app) lleva su `loading.tsx` (salvo la consola, donde la redirección 307 sin sesión importa); y un 418 se reproduce con un bucle de 100+ visitas antes de dar algo por arreglado.
- Con `loading.tsx`, `notFound()` llega con estado 200: las pruebas que pedían 404 a un acta o cotización ajena pasan a comprobar el contenido (página no encontrada y ningún dato ajeno).
- `eliminar_empresa_prueba` fallaba desde 033a con cualquier devolución de venta (devolucion_lineas → venta_lineas es RESTRICT y se borraba venta_lineas primero). La prueba integral del bloque ahora llena TODAS las tablas en B y comprueba que no queda ninguna fila con su empresa_id en ninguna tabla (lista leída de information_schema, no escrita a mano); y se verificó que falla con la versión vieja (control negativo).
- La marca activa del menú con `startsWith(href)` enciende dos entradas cuando una ruta es prefijo de otra (/productos y /productos/precios; /cuenta y /cuentas-por-pagar): marcar solo la más larga que coincida por segmento.
- Pruebas de base de distintos frentes se pisan: una prueba que confirma (commit) una compra sobre «el producto de prueba» le da un tercer lote, y otra que suponía «exactamente dos lotes» falla solo en la suite unida. Lo que se compara se mide en la base (lo vendible real), nunca se supone.
- Al sembrar datos que antes creaba la prueba (numeraciones DSSE), revisar las aserciones que fijan el valor que ponía la prueba (prefijo DSE).
- Regenta IA y Reportes deben dar la misma cifra: la herramienta de ventas resta las devoluciones el día en que se hacen, igual que Reportes.
- (Frente 3-C) Al cambiar la versión del catálogo sin internet (v2 → v3), buscar las pruebas que la fijan (control-especial.mjs la comparaba).
- Con `loading.tsx`, Next 15 transmite la metadata dentro del `<body>`: el `<title>` («Estado de cuenta · Regenta») aparece en el DOM y `getByText("ESTADO DE CUENTA")` (subcadena, sin distinguir mayúsculas) contaba 2. En pruebas de texto de documentos: `{ exact: true }`.
- Con 23 entradas el menú del dueño no cabía en 1440×900 y la barra de desplazamiento estaba oculta: Gestión quedaba escondida sin pista. Menú compacto en escritorio y barra fina visible; al sumar entradas, mirar la captura del dueño a 900 px de alto.
- (06/11, auditoría) Nunca agregar ni editar archivos de db/migrations mientras corre una batería en ese worktree: cada suite hace db-reset y lee la carpeta; una migración a medio escribir tumbó 10 suites («RESET FALLÓ»). Cambios de código y migraciones, después de la batería (o en otro worktree).
- El ejecutor de migraciones (db-reset) registra cada archivo en regenta_migraciones: la migración NO lleva su propio insert (da clave duplicada). El insert va solo en el archivo de producción db/produccion/*.sql.
- `loading.tsx` con `<main>` dejaba dos `<main>` en pantalla mientras React revela la página (hasta ~300 ms después de «load»): rompe el modo estricto de Playwright y la semántica. El esqueleto de carga va en `<div role="status" aria-busy>`.
- Un `sr-only` (position: absolute) dentro de una tabla con desplazamiento lateral toma como referencia un ancestro fuera del contenedor y ensancha toda la página en celulares (/prediccion a 320–412 px): `table { position: relative }` en globals.css.
- Pantallas de 320 px (iPhone SE de 1.ª generación, plegables): revisar la cabecera pública; con px-5 el botón «Probar gratis» se salía 11 px.
- Controles de texto (Renombrar, ×, «¿Olvidaste tu contraseña?») de 20 px de alto son difíciles de tocar: mínimo 24 px (WCAG 2.5.8), con py-1.5 -my-1.5 para no mover el diseño.
- (06/11) La API de Anthropic rechaza un bloque de texto vacío en el historial («text content blocks must be non-empty»): la IA a veces abre un texto y pasa directo a una herramienta. Al armar el turno del asistente se quitan los textos vacíos; el mock de ia.mjs ahora responde 400 como la API real.
- La suite ia.mjs no se puede repetir dentro del mismo minuto: el límite de la demo (8 preguntas por minuto por IP) vive en memoria del servidor. Entre corridas, esperar 60 s.

## 2026-11-07 · Costos reales antes de fijar precios
- El documento adicional se publicó a $20 y a Regenta le cuesta ≈ $21 en MATIAS (paquete de 30.000): se vendía a pérdida. Subido a $50.
- El certificado digital NO va incluido en el paquete de MATIAS (solo el primero, como bono): cuesta $104.000/año por NIT. Antes de dar un costo o un margen, leerlo en la página oficial del proveedor, no de lo anotado.

## 2026-11-07 · Regenta IA «se cortaba»
- La API rechazaba el historial si cualquier mensaje pasaba de 2.000 caracteres: tras una respuesta larga de la IA (tablas, pedido), la pregunta siguiente fallaba con «Escribe tu pregunta». Validar la pregunta nueva, no el historial; el historial se limpia (orden, vacíos, errores) y se recorta en el servidor.
- Probar siempre una conversación de varios turnos con respuestas largas, no solo una pregunta suelta. Reproducido en la demo publicada antes de corregir.

## 08/11/2026 · Visitas a la demo
- La batería reutiliza el mismo servidor: los limitadores en memoria (por IP «local») se llenan con endpoints y luego fallan suites como admin («Demasiados intentos»). Reiniciar el servidor antes de una suite que activa cuentas, o correr admin antes que endpoints. No es un fallo del código.
- npm test (db.test) exige la base recién reiniciada (db-reset): tras la batería e2e da 36 fallos falsos.
- Cada ruta nueva de src/app/api debe añadirse al contrato de tests/e2e/endpoints.mjs o la suite falla («todas las rutas de la API están en el contrato»).
- Las cookies de primer contacto se escriben en un efecto del cliente: en las pruebas, esperar a que exista antes de navegar.

## 08/11/2026 · UX táctil: 44 px para todo lo que se toca
- Oscar: «nada debe ser grande o pequeño, debe ser perfecto para todos los dispositivos». La suite de dispositivos solo avisaba entre 24 y 32 px y solo miraba botones y campos: dejaba pasar enlaces sueltos (pestañas, filtros, «Ver todas») de 16–34 px.
- Regla: en pantallas táctiles (pointer: coarse) todo lo que se toca mide ≥ 44 px; la regla vive en globals.css (una sola vez, no clase por clase) y la suite falla por debajo de 44. Con ratón no cambia nada.
- Un `min-h-*` de Tailwind en un control gana a la regla global (clase > elemento): no usar alturas mínimas menores de 11 en controles.
- Los enlaces `inline` no aceptan min-height: si un enlace va solo (no dentro de un párrafo), darle `block` o `inline-block`, o que su contenedor sea flex/grid.
- En globals.css no usar selectores de clase de Tailwind (.flex, .block…) en reglas propias: Tailwind copia la regla en cada `@apply` de esa utilidad (quedó 15 veces y alcanzó clases por accidente). Usar `[class~="flex"]`. Las clases de componente con display propio (.pastilla) hay que nombrarlas.
- Flotantes (position: fixed): en celular horizontal (342 px de alto) el panel «Pruébalo en 3 minutos» se salía por arriba y no se podía minimizar. Todo panel flotante lleva `max-h-[calc(100dvh-…)] overflow-y-auto`; la suite de dispositivos comprueba que todo flotante visible cabe entero en la pantalla, también con el recorrido abierto.

## 08/11/2026 · Compras desde la factura del proveedor
- Una muestra de «factura» puede ser otra cosa: el ZIP de Pasteur era una NOTA CRÉDITO. Leer el tipo del documento (Invoice/CreditNote/DebitNote) y nunca cargar inventario con una nota.
- Muchos programas meten lote y vencimiento DENTRO de la descripción («(FECHA VENCIMIENTO: dd/mm/aaaa)(LOTE: x)»): sacarlos y limpiar el nombre antes de buscar en el catálogo.
- Emparejar por nombre: coincidir solo en cifras («500mg», «x100») o en la forma («tableta») no es el mismo producto; ante la duda, la persona elige y se recuerda por proveedor.
- autoFocus en un buscador: en el celular abre el teclado y baja la página, escondiendo lo de arriba. Enfocar solo con puntero fino (PC con lector).
- La consola (/admin): un `loading.tsx` en la raíz de /admin quita el React 418 (0 de 420 visitas) PERO rompe la seguridad: las páginas redirigen a la entrada desde dentro del límite de Suspense, así que la respuesta pasa a ser 200 y la redirección la hace el navegador (13 fallos en admin, consola-clave y demo-visitas). Revertido. El arreglo correcto es comprobar la sesión en el layout (fuera del límite) antes de añadir el loading.tsx; pendiente.
- Tres proveedores más (09/11): cada uno manda el lote distinto. Allers en el XML («VencimientoLote» = «aaaammdd-lote», varios con «;» y sus cantidades → partir la línea); AXA y Zanecol solo en el PDF del ZIP (leerlo con IA y casarlo por código o por nombre: Zanecol ordena el PDF distinto al XML). AXA usa ZIP64 aunque el archivo pese 47 KB. AXA pone «precio de referencia» (PricingReference 01) en todas las líneas: bonificada es solo valor de línea 0. Fletes y domicilios son cargos, no mercancía.
- Productos nuevos en la factura (09/11, Oscar): mandar a crear el producto en otra pantalla rompe la compra. Se crean en la misma tarjeta «Por emparejar», con lo que dice la línea (nombre, código, unidades por caja leídas de «CJA X 30», IVA) y precio sugerido con margen visible; «crear todos» primero los abre para revisar y luego los crea. Emparejar a mano un producto que va en caja debe entrar como cajas, no como sueltas.
- Cifras grandes en tarjetas de dos columnas: siempre `text-[clamp(20px,6.5vw,30px)] [overflow-wrap:anywhere]` y `min-w-0` en la tarjeta (como `Dato`). En Inicio, «Se vencerían» pasó a 8 cifras y desbordó el iPhone SE: los datos crecen solos.
- Comprobación en vivo con la IA real (09/11): AXA 24/24 lotes del PDF, Zanecol 4/4, Allers y Pasteur exactos; fotos de Zanecol, AXA y el tiquete real: todas las líneas exactas. Pero la IA leyó «FVZ 7037» como «FVZ-7037» y la regla de factura única comparaba el número tal cual: la misma compra podía entrar dos veces y duplicar inventario. Los números de documento se comparan solo por letras y cifras (SQL 041 + aviso de repetida).

## 09/11/2026 · Auditoría extrema (5 revisores en paralelo)
- Repartir la auditoría por áreas (web pública, caja, compras, DIAN/reportes, seguridad) y con revisores que no conocen el producto encontró ~140 fallos que las 30 suites no veían: las pruebas confirman lo que uno ya pensó, no lo que no pensó.
- Una cita normativa «de memoria» de un revisor no se corrige sin leer la fuente: se verificaron E.T. 484 (la anulación resta en su periodo), 488/493 con el oficio DIAN 15660/2026 (el no responsable no descuenta IVA: es costo) y Res. 165/2023 arts. 22, 36, 37, 42 y 43 (las notas no tienen numeración autorizada; 48 h para transmitir).
- «Cache-Control: no-store» en TODA la API rompió la batería: con no-store, una petición cuyo cuerpo la página no lee (los eventos de la demo, «fire and forget») queda abierta y la página nunca llega a «networkidle». Sin caché solo en las lecturas GET con sesión (en conSesion), y no en POST.
- No correr una prueba suelta mientras la batería usa el mismo puerto y la misma base: los resultados de ambas quedan inválidos (500 y «RESET FALLÓ» falsos).
- Cambiar la regla de un dato compartido (la demo es «no responsable de IVA») cambia lo que esperan otras pruebas: la de compras pasa a declarar explícitamente si la droguería es responsable, y el otro caso se prueba aparte.
- Un ZIP de 17 KB puede inflarse a 1,4 GB: descomprimir solo lo que se va a leer y con un tope total, nunca confiar en el tamaño que declara el ZIP ni en entradas repetidas.
- Al insertar código en una línea que ya tenía más instrucciones, un comentario «// …» añadido a mitad de línea se tragó el resto (setCobrando, setCobrado, setPedido): la caja seguía «cobrando» y no decía «quedó cobrado». Los comentarios van en su propia línea; tras cada edición automática, buscar «// .*; \w+(» en la línea.

- Al apagar una función por variable de entorno, revisar también las sesiones ya emitidas con la marca vieja (la cookie «inscribir» de la consola seguía obligando a los dos pasos). Leer la marca condicionada al interruptor.

## Certificado de firma (09/11/2026)
- El .p7b que manda la ECD (Viafirma) es solo la cadena pública: no firma. MATIAS exige el .p12/.pfx con su contraseña (POST /certificate). En Maticerts el .p12 se descarga de la solicitud procesada; la contraseña sale en esa página y la escribe Oscar, nunca yo.
- MATIAS no acepta el client_uuid de su propia empresa: Farmagenéricos (mismo NIT que la casa de software) emite con la cuenta principal, sin client_uuid. Regenta lo marca guardando el UUID de la cuenta principal y solo si el NIT coincide (consola y emisión).
- Primera factura real (09/11/2026): FGE1 aceptada; la nota crédito NCF1 la rechazó MATIAS («resolution_number es requerido»). Las notas no tienen resolución DIAN, pero MATIAS la exige y la busca por tipo y prefijo: la nota lleva el número de resolución del documento que corrige y la resolución de la nota se registra en MATIAS (tipo 5/4, 94/93). Lección: una prueba con el proveedor simulado no sustituye un documento real de punta a punta (factura **y** su nota).
- Una droguería puede facturar en producción con el POS en pruebas: «habilitada» = factura o POS en producción, y en ese caso el POS de pruebas se bloquea (no vale ante la DIAN).
- Regla 90 de la DIAN («documento procesado anteriormente») no es un rechazo: el documento ya está en la DIAN. Se consulta GET /status en MATIAS y, si está validado, se toma como aceptado con su CUFE/CUDE.
- (09/11, migración Alegra) Las herramientas MCP de Alegra devuelven ~4 KB por producto: extraer en paralelo con
  subagentes que escriben JSONL compacto en archivos, nunca por el contexto principal. `getInvoices` con `detail: true`
  trae las líneas de cada factura en la misma página (no hace falta pedir factura por factura).
- Una cuenta de Alegra puede tener varias bodegas/centros de costo de negocios distintos (FARMAGENERICOS y FARMAHUB AMBALA):
  filtrar por centro de costo antes de migrar ventas, clientes y cartera.
- La migración de existencias se comprueba dentro de la misma transacción (producto por producto contra el archivo):
  si no cuadra, se deshace todo.
- (09/11) La demo cambia con la fecha (existencias y vencimientos relativos a hoy): una prueba no puede suponer que «el
  primer acetaminofén» tiene una caja completa. Elegir por API un producto con existencias suficientes para lo que se hace.

## 10/11/2026 · Corregir lotes (corrección de Oscar)
- Al migrar datos de otro sistema, todo lo que puede venir mal digitado (código de lote, fecha de vencimiento) necesita
  una forma de corregirse en la aplicación ANTES de migrar: si no, el error de origen queda congelado (los 3 lotes
  «vencidos» de Alegra no se podían arreglar). Cada corrección con motivo y auditoría antes/después, sin tocar existencias.
- Una prueba que elige datos de la demo con `limit 1` sin `order by` cambia de producto entre corridas: ordenar siempre.

## 10/11/2026 · Refrescos que no llegan a la pantalla (Next.js 15)
- Mismo fallo del enrutador que las navegaciones colgadas, pero con router.refresh(): la respuesta del servidor llega
  (200) y la pantalla no la aplica. Medido tras guardar un ajuste: 2 de 20 sin el historial al día. Afectaba a las 15
  pantallas que guardan y refrescan (abonos, cartera, turnos, clientes, temperatura, consola…).
- Solución: `useRefrescar()` (src/lib/refrescar.ts) + `<MarcaRender />` en los layouts de la app y la consola. Cada render
  del servidor lleva una marca nueva; tras router.refresh() se espera a que la marca cambie, si no se reintenta (3 veces)
  y como último recurso se recarga. Medido después: 0 de 60, sin recargas ni pérdida del mensaje de éxito.
- Regla: no usar router.refresh() directo; siempre `void refrescar()`. Un fallo intermitente en e2e es real hasta medirlo
  en bucle; leer el cuerpo de la respuesta en el reproductor cambia los tiempos y oculta el fallo.

## 10/11/2026 · Datos migrados que la pantalla no muestra (corrección de Oscar)
- Migrar los datos no basta: hay que mirar CADA pantalla donde el usuario los va a buscar. Clientes contaba solo las
  compras de Regenta (los 255 de Alegra salían «0 compras») y cortaba en 200 sin avisar; Inventario «Todo» cortaba en
  200 de 872; el historial de Alegra solo se veía con un botón aparte y sin informes. Regla: toda lista con `limit`
  dice «N a M de T» y pagina; nada se corta en silencio.
- Una droguería que vende a empresas necesita la factura en tamaño carta con logo, cliente completo y lote/vencimiento
  por producto; la tirilla térmica es para el mostrador. Una factura agrupa por producto vendido (los lotes van dentro),
  nunca reparte la cantidad en decimales por lote.
- Lo que el usuario usa para trabajar fuera (inventario, historial) se descarga en Excel real (.xlsx), no solo CSV.
- En la demo pública no se suben imágenes (logo): cualquiera la usa.

## 10/11/2026 · Revisión independiente (código, UX y pruebas para romper) antes de dar algo por terminado
- Tres revisores que no vieron el trabajo encontraron 1+8+... hallazgos reales que 35 suites en verde no veían: cifras que
  no cuadran entre pantallas (saldo de Alegra sin restar abonos de Regenta), datos de hoy usados para documentos de ayer
  (régimen de IVA, lote corregido), errores con enlaces malformados en 19+ pantallas. Regla: para trabajo grande, revisión
  independiente + arreglo + batería, siempre.
- Next entrega un parámetro repetido (?q=a&q=b) como lista: `.trim()` revienta. Se resuelve en un solo punto
  (src/middleware.ts deja el primero). Los ids se validan con el UUID estricto, no con /[0-9a-f-]{36}/.
- Lo que muestra un documento ya emitido (factura) sale de la venta, no del estado actual de la empresa o del lote:
  régimen de IVA por lo cobrado; lote corregido después se muestra con el original.
- La consola ya tiene loading.tsx sin perder los 307: el acceso se decide en el layout con la ruta que pone el
  middleware (x-ruta). Medido: 0 errores 418 en 450 visitas. Las pruebas esperan a que se vaya «Cargando»
  (tests/ayudas/carga.mjs): React 19 agrupa el cambio del esqueleto a la pantalla (~300 ms).
- Un detector de errores que busca «digest» en el HTML siempre acierta (Next lo manda siempre): mirar el registro del servidor.
- Con loading.tsx un campo aparece en el HTML antes de que React lo active: una prueba que sube un archivo justo al cargar pierde el evento. Esperar a networkidle (o a que se vaya «Cargando») antes de interactuar.

## 10/11/2026 · Publicar sin comprobar la migración tumbó la caja (incidente)
- Se publicó el código que usa columnas de la migración 046 con el «listo» de Oscar, sin comprobar que la migración
  estuviera en la base de producción. No estaba: /caja y /equipo dieron error de servidor. Se volvió producción a la
  versión anterior con un commit nuevo (commit-tree del árbol anterior; nada se borra) en minutos.
- Regla: antes de empujar a main un código que necesita una migración, VERIFICAR en producción que la migración está
  (consola → Sistema muestra la última migración aplicada, o la consulta a regenta_migraciones que pega Oscar). Y
  después del despliegue, abrir /caja e /inicio de verdad (con captura), no solo hacer fetch: el error de Next llega
  dentro del HTML en streaming y un fetch con «ok» no prueba nada.

## 10/11/2026 · «Producto agotado» tras crearlo (bajalenguas caja x 500)
- El formulario de producto no tenía dónde poner existencias: el usuario escribió sus 36 cajas en «Unidades por caja» y el
  producto quedó sin lotes (agotado) y con precios absurdos. Regla: todo formulario de alta debe ofrecer el dato que el
  usuario espera poner ahí (en droguerías: lote, vencimiento y cantidad); las casillas que se confunden llevan aclaración
  («no son las existencias») y avisos cuando el dato no cuadra con otro (nombre «caja x N», precio por unidad × unidades).
- Los límites de cantidad tienen que ser los del negocio, no un número cómodo (antes 1.000 unidades por caja en el
  formulario y 10.000 en la importación: incoherente).

## 11/11/2026 · «Ganancia −$561 millones» y «las ventas de ayer no salen»
- Un campo «costo por unidad» junto a un selector «Contar en cajas» invita a escribir el costo de la caja. Regla: el costo sigue la misma unidad que elige la persona (caja o unidad), se guarda por unidad y se valida contra el precio de venta (cliente y servidor: más de 3 veces el precio por unidad sin IVA no entra).
- Un reporte nunca debe mostrar una cifra absurda sin explicarla: lo que no cuadra (costo > 3 × lo cobrado) se saca de la utilidad, se dice cuánto es y se corrige desde el mismo aviso.
- Un buscador por fechas que se llama «Historial» tiene que encontrar TODAS las ventas (Regenta y Alegra), no solo las migradas.
- Cantidades en unidades base («18000») no se entienden en productos por caja: mostrar «18.000 und · 36 cajas».
- (11/11/2026) «Del 1 al 10 salen 3 millones y en Alegra teníamos más de 8»: un reporte que deja fuera parte de las ventas (aunque lo avise en un banner) da un total falso. Regla: los totales del rango son Regenta + Alegra (vendido, ventas, IVA, días, medios, productos); solo la ganancia es de Regenta, y se dice por qué.
- (11/11/2026) Una migración de ventas no está completa sin sus notas crédito: en Alegra una factura anulada con nota crédito sigue «closed», y el historial la contó como vendida ($268 M de más). Regla: al migrar documentos, traer también los que los modifican (notas crédito/débito, anulaciones) y cuadrar el total contra el reporte del sistema de origen.

## 14/11/2026 · Entorno de la batería
- El servidor de la batería necesita: REGENTA_ADMIN_DOS_PASOS=1 (las suites prueban la consola con dos pasos aunque en producción esté apagada), REGENTA_CRON_KEY=cron-prueba-0123456789abcdef0123456789 (ingresos, operación, endpoints), Wompi/Stripe de prueba (pagos), ANTHROPIC_API_KEY=prueba-local + REGENTA_IA_URL=http://localhost:4601 con IA_MOCK_PUERTO=4601 (ia, compras-factura), REGENTA_DEMO_SIN_LIMITES=1 solo para gestion y precios-lotes (la demo protegida rechaza importar y aplicar precios con 403), y un servidor aparte en :4540 con MATIAS simulado (habilitacion).
- Base recién reiniciada y servidor recién arrancado en cada suite: con datos acumulados fallan reportes, resultados, lotes, dian-soporte y dispositivos sin que haya error real.
- Al publicar una migración nueva, subir también MIGRACION_ESPERADA (src/lib/version-db.ts); la unitaria version-db lo detecta.

## 16/11/2026 · «Las llaves de Stripe ya las tenemos del proyecto farmacia»
- Pedí crear llave y webhook nuevos cuando Oscar ya tenía la llave de Stripe (la de la LLC) puesta en el portal de Farmagenéricos.
- Regla: antes de pedir credenciales, buscar en chats anteriores y en los otros proyectos qué llaves existen y reutilizarlas
  (la misma cuenta de Stripe sirve para todos los sitios). No exigir piezas opcionales: Stripe en Regenta funciona solo con
  STRIPE_SECRET_KEY; el webhook acelera pero no es obligatorio (confirmación al volver + sincronización horaria).

## 17/11/2026 · «Crea un módulo nuevo de control especial / Anexo 13» cuando ya existía
- El prompt pedía un módulo nuevo con su propio libro de cantidades, Supabase/vitest y un flag que ocultara la sección;
  el código real ya tenía control especial (030), usa pg + node --test, y un flag habría escondido el libro a quien ya lo
  usa. Regla: antes de construir, leer el repo y contrastar el pedido con lo que existe; ampliar, no duplicar.
- Una sola fuente de verdad para cantidades reguladas: los movimientos de inventario. El libro y el informe se CALCULAN;
  un segundo libro con cantidades propias acaba descuadrado.
- Código que depende de una migración nueva debe tolerar que aún no esté (to_regclass) para no repetir el 10/11.
- La regla del negocio se verifica con la norma antes de modelarla: el art. 84 exige recetario oficial a todo medicamento
  de control especial (sobraba la casilla «recetario oficial» por producto).

## 17/11/2026 · Pruebas en navegador
- `isVisible()` de Playwright no espera: para algo que aparece tras una búsqueda con retardo, usar `waitFor()`.
- Reiniciar el servidor de pruebas matando el PUERTO (`fuser -k 4503/tcp`), no por nombre del proceso: `pkill -f "next start"`
  no lo mató y el servidor viejo siguió sirviendo una compilación nueva a medias.
- La suite admin necesita REGENTA_CABECERA_IP=x-real-ip en el servidor (límites de intentos por IP); sin eso falla
  «exige contraseña segura» sin que haya error real.
- Leer una columna nueva con `to_jsonb(p) ->> 'col'` para tolerar que falte la migración arma el JSON de TODA la fila por
  cada producto: en el filtro de la búsqueda de la caja la hizo 2-3 veces más lenta y rompió la prueba solo-factura
  (Enter antes de que llegaran los resultados). Regla: comprobar una vez por proceso si la migración está y usar la
  columna directa; nada caro por fila en la ruta de la caja. Comparar contra la rama base cuando una suite vieja falla.

## 17/11/2026 · Auditoría integral (rama audit/regenta-enterprise-quality)
- Una prueba que solo mira que un botón esté activo no prueba la operación: «con consumidor final se puede cobrar» pasaba
  y el cobro fallaba en la base (AUD-01). Regla: cada flujo de dinero se prueba hasta el registro en la base.
- Ocultar en la pantalla no es un permiso: el cierre ciego mandaba las cifras al navegador (AUD-02) y el vendedor entraba
  por URL a Inventario y descargaba el Excel (AUD-04). Regla: lo que un rol no debe ver no sale del servidor.
- Toda escritura que mueve dinero lleva idem_key y bloqueo, también las de la consola (AUD-03).
- Una migración de datos no «activa» lo que el sistema anterior tenía inactivo: un ítem dado de baja con saldo es casi
  siempre un saldo fantasma (641 montelukast en Farmagenéricos, AUD-06). Se avisa y se pide decisión explícita.
- Las pruebas de concurrencia van en conexiones y transacciones separadas confirmadas (Promise.allSettled), no en la misma
  transacción: así es como fallaría en producción.
- La copia aparte en /home/claude/regenta-w (tar sin node_modules/.next + enlace a node_modules) permite compilar y probar
  en :4505 contra la base regenta_audit sin tocar la batería que corre en :4503.

## 2026-11-18 · «Sin respuesta» no es «rechazado»
- Un plazo vencido sin respuesta del proveedor no prueba que la DIAN rechazó el documento: marcarlo «rechazado» lo volvía descartable (anular sin nota crédito) aunque la DIAN pudiera tenerlo validado. Regla: solo una respuesta definitiva del proveedor cambia el estado fiscal; el tiempo solo cambia la cadencia de reintentos y los avisos.
- Probar `procesarCola` de punta a punta: servidor con `REGENTA_DIAN=matias` y la droguería sin conectar en MATIAS da un error «para reintentar» sin necesidad de simulador (tests/e2e/dian-48h.mjs).

## 2026-11-18 · Parches de funciones en producción: saltos \r\n
- Una función creada pegando SQL en el editor de Supabase guarda saltos `\r\n`: un `replace` con texto exacto de varias líneas no la encuentra (054 falló en producción, sin cambios gracias a la transacción). Regla: anclas de una sola línea o `regexp_replace` con `\s*` entre sentencias, y probar el parche sobre una copia de la función con `\r\n`.

## 19/11/2026 · Pruebas que dependen de la fecha o de una regla nueva
- control-especial daba por hecho que una dispensación de hace 18 días cae en el mes anterior: falla del día 19 en adelante. Regla: una prueba con fechas relativas compara contra el inicio de mes calculado, nunca supone el día del mes.
- mostrador cobraba en POS una venta de $337.200: desde la 053 (tope de 5 UVT) la caja la bloquea y ofrece factura. Regla: cuando entra una regla de negocio nueva, correr la regresión COMPLETA antes de dar el cambio por terminado; las pruebas que cobran ventas grandes pasan por la factura (aFacturaSiSupera).

## 20/11/2026 · Un dato mal cargado no puede inflar un total
- Cualquier total a costo (inventario, ganancia, IA) aplica la misma regla de «costo por revisar» y lo muestra aparte con
  su corrección; una sola definición compartida (reportes.ts), no una por pantalla.
- La anulación de una venta devuelve existencias: si el lote se creó solo para facturar (mercancía que nunca llegó), queda
  stock fantasma. Revisar el kardex del producto antes de concluir.
- Predicción para un distribuidor: un pedido puntual (una sola fecha de venta) no es ritmo de venta. Y el ritmo se dice
  en cajas, no en unidades sueltas.
- Antes de reiniciar el servidor de pruebas, comprobar que el viejo murió (`pkill -f next-server`): si no, se prueba el
  build anterior.
- El «unitCost» de la ficha de Alegra NO es el costo real (Ultra Fer: ficha $30.000, real $25.335 = FE-109 $12.160.800 / 480).
  Un costo solo se pone desde la factura del proveedor o un cálculo ya verificado con Oscar; si no, se pregunta.

## 20/11/2026 — Paralelizar consultas no aceleró Inicio en producción
- Error: repartir Inicio en tres transacciones a la vez (Promise.all) pasó en local y en las pruebas, pero en producción la mediana subió de ~1,5 s a ~2,5 s: cada transacción paralela pide otra conexión TLS al pooler de Supabase (pool de 3 por instancia) y abrirla cuesta más que lo ganado. Se revirtió.
- Regla: un cambio de velocidad se mide en producción antes y después con varias repeticiones (mediana); si no mejora, se revierte. Lo lento de Inicio son las consultas pesadas sobre los datos reales (predicción, riesgo de vencimiento, alertas): el siguiente paso es EXPLAIN ANALYZE en producción, no más paralelismo.

## 27/11/2026 · Ficha de G2: la marca es Regenta, no Farmagenéricos
- Error: en el alta de G2 dejé los campos «Vendor Domain/Vendor Name» que el formulario traía rellenos (farmagenericoscolombia.com / Farmagenéricos Colombia). Resultado: «By Farmagenéricos Colombia», vendedor Farmagenéricos y URL /products/farmagenericos-colombia-regenta. También puse la URL de LinkedIn cortada.
- Regla: en cualquier directorio o perfil externo de Regenta, la marca, el vendedor, la web y el dominio son Regenta / regenta.pro; nunca aceptar valores precargados sin revisarlos, y copiar las URL de perfiles desde src/lib/sitio.ts (LINKEDIN), no de memoria. Revisar la ficha publicada (nombre, vendedor, web, slug) antes de darla por buena.

## 28/11/2026 · App Android (TWA) de Regenta
- Reutilizar el montaje de Staggio (cookie de modo app, [data-compra], 403 en el alta de pagos, Bubblewrap en Actions y
  firma local). Los webhooks de pago no llevan la cookie: bloquear por cookie no los afecta.
- La cancelación de la renovación NO es una compra: se deja disponible dentro de la app.
- Antes de culpar a un cambio de un e2e rojo, repetir la prueba sin el cambio (git stash -u + build): gestion.mjs ya fallaba.
- La base local de pruebas (puerto 5433) se pierde si se recicla el contenedor: initdb en /tmp/pg5433d con trust, postgres
  como tarea en segundo plano y npm run db:reset.

## 28/11/2026 · Subir archivos a Play Console sin que Oscar arrastre nada
- file_upload de Chrome solo acepta archivos compartidos por el usuario (rechaza el scratchpad y /mnt/user-data/outputs).
- Solución: publicar el archivo en regenta.pro/capturas/* (netlify.toml ya da CORS «*» a esa ruta), y desde la pestaña de
  Play Console hacer fetch → File → DataTransfer → input[type=file].files + evento change. Funciona para .aab e imágenes.
  Quitar del repo el .aab temporal en el despliegue siguiente.
- En la ficha, las imágenes se suben a una biblioteca lateral: la primera va a la sección que abrió el panel; las demás
  pueden caer en otra sección (Foldable). Para añadir a «Phone screenshots»: Add assets de esa sección → en la biblioteca,
  flecha → «Add». Comprobar los contadores «n / 8» antes de guardar.

## 01/12/2026 · «Va lentísimo» y «nadie compra»
- Medición real en producción (desde España): función sin base ~0,33 s con picos de 0,7–1,4 s (arranque en frío) y cada
  ida a la base ~10–15 ms. Una pantalla con 3 transacciones separadas paga 9 idas solo en begin/commit.
- Regla: una pantalla = una transacción. La comprobación de sesión (cada petición) va en UNA consulta sin transacción; el
  dato pequeño que ya trae la sesión (correo) no se vuelve a pedir.
- Regla: antes de decir «la región es el problema», mirar Netlify → Functions → Region (ya estaba en GRU, igual que Supabase).
- Conversión: 183 personas en 90 días, 8 probaron la demo y ninguna dejó un dato. Una demo sin captura de contacto es
  tráfico perdido: se piden nombre, droguería y WhatsApp al entrar (con salida discreta) y el aviso llega al momento.
- Antes de proponer una mejora de embudo, leer lo que ya existe (ModoDemo ya tenía ofertas tras la venta y al salir): no
  vender como nuevo algo que ya está.
- 01/12/2026 (día 1 del mes): en Ventas, «Hoy» y «Este mes» tienen las mismas fechas y se marcaba «Hoy» aunque el rango
  por defecto es «Este mes». El rango elegido manda sobre la coincidencia de fechas. Las pruebas de fechas se rompen el
  día 1: hay que pensar en ese día al escribir la lógica de rangos.

## 01/12/2026 · Factura del proveedor «duplicada» que no lo era (Carlos)
- El número solo no identifica una factura: la identidad es el CUFE; el número cuenta únicamente si la fecha y el CUFE no lo contradicen.
- Lo que lee la IA de una foto se valida antes de usarlo como clave (número con cifras, no la resolución DIAN 18764…).
- Un aviso de bloqueo siempre ofrece la salida (aquí: adjuntar el archivo a la compra que ya existe).

## 04/12/2026 · Batería e2e en local: lo que parecía fallo era entorno
- gestion.mjs: arrancar el servidor con REGENTA_DEMO_SIN_LIMITES=1 (si no, la demo protegida devuelve 403 al importar). Los «sin errores de JavaScript» que fallan con ERR_TUNNEL_CONNECTION_FAILED son recursos externos bloqueados por la red del entorno, no la app.
- ia.mjs: el proceso de la prueba debe llevar el MISMO REGENTA_SESSION_SECRET que el servidor (firma el JWT del vendedor); si no, falla «al vendedor no se le ofrecen…» en falso. Correrla una sola vez por arranque: la segunda da 429 por el límite de preguntas.
- Antes de recompilar, matar next-server (pkill -f next-server): si no, el nuevo arranque da EADDRINUSE y las pruebas corren contra la compilación vieja.
- Bug real corregido: el recorrido de la demo tapaba «Importar productos» en escritorio. Ahora solo se abre solo en /inicio; en las demás pantallas queda recogido.

## 08/12/2026 · Copias de seguridad independientes
- Regla: los datos de los clientes siempre recuperables. Copia diaria verificada (restauración + conteo de filas), cifrada, en R2, fuera de Supabase. Ver tasks/copias-de-seguridad.md.
- Al extraer URLs de un volcado COPY, cortar en cualquier espacio en blanco (las columnas van separadas por tabuladores).

## 09/12/2026 · QA diaria: un tercero en el pie tumbó la auditoría y tapó un fallo real
- El sello de ComparaSoftware (imagen externa en el pie, 02/12) hacía que auditoria.mjs se cayera entera (ENOTFOUND al
  pedir la imagen) y que dispositivos/gestion dieran «errores de consola» en cada página pública. Con la suite caída nadie
  vio que la descripción de /prueba medía 207 caracteres (máx. 160). Regla: las pruebas no dependen de la red de fuera;
  los recursos de terceros se sirven locales con tests/ayudas/terceros.mjs (aislarTerceros / esTercero) y lo real se
  comprueba en vivo. Un tercero nuevo en una página pública se añade a TERCEROS en el mismo commit.
- Una suite que se cae a la mitad no es «entorno»: hay que dejarla correr hasta el final para ver lo que esconde.
- Fechas en pruebas = fecha de Colombia (toLocaleDateString("en-CA", { timeZone: "America/Bogota" })), igual que la app.
  Con toISOString, de 7 p. m. a medianoche de Bogotá «ayer» en UTC sigue siendo hoy allí (producto-lote falló así).
- Un control que recarga la página al cambiar (ElegirCaja) se prueba esperando la recarga (Promise.all con
  waitForEvent("load")); leerlo antes da el valor viejo 1 de cada 4 veces (cajas.mjs).
- Cuelgue único de auditoria en /documentos/contingencias (el servidor no respondió en 30 s, 1 de 6): coincidió con un
  checkpoint de Postgres de 18 s en el entorno. Una sonda de ~1.000 cargas por rol no lo reprodujo (0 lentas, 0 esperas
  en la base). Si vuelve: misma sonda (medir cada goto y volcar pg_stat_activity) antes de tocar código.
- Antes de cambiar un componente por un «fallo» visto en una prueba, demostrar el fallo con una prueba que falle con el
  código viejo (el supuesto parpadeo del selector de caja no existía; se deshizo el cambio).

## 10/12/2026 · QA diaria: «No hay productos» mientras se teclea en la caja
- solo-factura falló 1 de 6: esperaba `[data-resultado]` sin acotar y lo encontraba en «Ofrécelos primero» (misma fila,
  aparece cuando la demo tiene lotes por vencer) antes de que respondiera la búsqueda; Enter sin resultados no agregaba.
  Regla: en la caja, esperar siempre `[aria-label="Resultados"] [data-resultado]` (con el nombre si se va a pulsar Enter).
- Leyendo el render salió un fallo real: con el primer carácter la caja decía «No hay productos con «a»» durante la
  espera de 140 ms y la consulta (sonda con MutationObserver: 3 de 3). Ahora el aviso solo se dice del texto cuya búsqueda
  ya respondió (`buscado`, que se vacía al vaciar el buscador: si no, repetir el mismo código escaneado lo volvía a
  mostrar, 3 de 3). caja.mjs vigila que no aparezca al teclear ni al repetir, y que sí salga con una búsqueda vacía.
- Un mensaje de «no hay» o de error que sale antes de tener la respuesta es un error a ojos del cliente: los estados
  vacíos se atan a la consulta que respondió, no a «no está cargando».
- dispositivos: un goto de /inventario/recibir no llegó a networkidle en 45 s (1 cuelgue en 4 vueltas = 3.031 cargas;
  sonda de 360 cargas de /inventario*: máx. 1,5 s, 0 lentas; Postgres sin bloqueos ni checkpoints largos). Mismo patrón
  de entorno que el del 09/12 en auditoria. Si se repite en la misma ruta, medir con la sonda antes de tocar código.

## 11/12/2026 · QA diaria: tercer cuelgue suelto de un goto, otra ruta
- auditoria: /control-especial/fichas no llegó a networkidle en 30 s (1 de 4 vueltas). Sonda de 480 cargas de
  /control-especial y /fichas (dueño y bodega, escritorio y móvil): mediana 1,0 s, máx. 1,2 s, 0 lentas, 0 colgadas.
  Es el tercer día seguido con un cuelgue único en una ruta distinta (09/12 contingencias, 10/12 inventario/recibir) y
  esta vez el contenedor de pruebas se reinició poco después: patrón del entorno, no de una pantalla. Si un día cae dos
  veces la misma ruta o aparece en producción, entonces sí se investiga el código.

## 12/12/2026 · Copia de seguridad a R2: fallaba cada noche desde el 09/12
- El rol `copia_seguridad` nunca se creó en Supabase («user not found»). Creado con contraseña aleatoria generada por la propia base; copia lanzada a mano en verde (79 tablas restauradas, archivo cifrado comprobado en R2).
- Regla: una copia no está montada hasta verla en verde y ver el archivo en el bucket.

## 13/12/2026 · QA diaria: «Registrando…» para siempre con la entrega ya guardada
- modo-interno falló 2 de 4 vueltas en el mismo punto (no navegaba tras «Registrar la entrega»). Sonda en bucle: 4 de 30
  se quedaban en /entregas/nueva con «Registrando…»: POST /api/entregas 200 y router.push sin efecto. Es el mismo fallo
  del enrutador de Next.js 15 (06/11 enlaces, 10/11 refrescos), ahora en navegaciones desde código, que la guardia no
  vigilaba porque solo miraba clics en enlaces.
- Solución: `useIr()` en src/components/GuardiaNavegacion.tsx avisa a la guardia antes de router.push; si la respuesta de
  la pantalla llegó y en 2,5 s la dirección no cambió, carga normal. Entregas, Iniciar conteo y el buscador (Ctrl+K) lo
  usan. Medido después: 0 de 40 colgadas (3 rescatadas por la guardia a ~2,7 s).
- Regla: nunca router.push/replace/refresh directos; useIr() y useRefrescar(). tests/navegacion.test.mjs lo impide.

## 15/12/2026 · Margen del no responsable de IVA (CASTHER)
- Error: el cambio masivo de precios (calcular_cambio_precios, 036) sumaba el 19 % encima del precio con margen aunque la droguería no fuera responsable de IVA, y su costo ya trae el IVA pagado (042). A un no responsable le inflaba el precio y le mostraba un margen falso. Corregido en la 062 (tarifa de venta = 0 si no es responsable) con prueba en db.test.
- Regla: todo cálculo de precio o margen debe usar la tarifa con la que la empresa VENDE (responsable_iva), no la del producto.
- Cuando Oscar dice «15 % sobre el precio de compra» es precio = costo × 1,15 (margen 13,05 % sobre la venta), no margen del 15 % sobre la venta.
- El IVA que un responsable (IA DEV) factura a un no responsable es correcto y obligatorio (E.T. arts. 420 y 437); para el comprador es costo. No se «devuelve» con notas crédito.
- Antes de un cambio masivo de precios, cruzar costos contra la factura de origen: 12 productos de CASTHER tenían el costo de la caja metido como costo por unidad y habrían salido a precios absurdos; se excluyeron.

## 15/12/2026 · Venta por debajo del costo (Farmagenéricos, 16 líneas)
- Un precio de línea escrito con IVA incluido casi igual al costo sin IVA se cobró por debajo del costo y nadie se enteró. Regla: toda venta compara cada línea con el costo del lote que descuenta (responsable: base sin IVA contra costo sin IVA; no responsable: total contra costo con IVA). La cajera ve solo «por debajo del costo», nunca cifras; el dueño ve la pérdida y confirma a propósito (auditoría).
- Para exigir algo en la venta sin tocar registrar_venta (en producción su texto trae \r\n): trigger AFTER INSERT en ventas (las líneas ya están insertadas) + marca de transacción (`regenta.bajo_costo`) que pone el servidor. Sin marca (código viejo) no se rompe nada.
- Un costo mal cargado no puede bloquear una venta: se reutiliza la regla de «costo por revisar» (más de 3 × el precio por unidad sin IVA) y diferencias de menos de $1 no cuentan.
- Cambiar el precio a mano por debajo del 1 % del precio daba 400 (la línea admite hasta 99 % de descuento): ahora la caja lo dice antes.

## 15/12/2026 · Datos de compras de CASTHER (Deisy) corregidos
- Compras cargadas dos veces (n.º 5, 37, 38, 39 y 40): anuladas con anular_compra. Deisy ya había bajado a mano parte del duplicado con ajustes «DUPLICADO»: antes de anular se devolvieron esas unidades con un ajuste de conteo, para no descontarlas dos veces. Regla: antes de anular una compra duplicada, mirar los ajustes del lote.
- Costo con IVA doble: en las facturas FGE el precio de los productos con IVA ya trae el IVA; al cargarlas se tomó como sin IVA y, siendo no responsable, se volvió a sumar el 19 %. Se corrigieron 265 líneas (41 compras) y 253 lotes dividiendo entre 1,19, con los valores originales guardados en auditoria (accion = correccion_costo_iva_doble). Hubo que desactivar un momento compra_lineas_proteger y compras_proteger (aprobado por Oscar).
- Regla: al cargar una factura de Farmagenéricos a un cliente no responsable, el costo es el total pagado (precio con IVA): iva_pct 0 y costo = precio de la factura, sin multiplicar.
- 9 líneas con errores de captura (sedas en metros, levotiroxina en unidades, etc.) quedan para revisar en tienda.

## 18/12/2026 · «¿Qué es eso de que no has revisado Regenta? Mira Alegra»
- La QA diaria dio la suite `migracion` por «omitida, faltan datos de Alegra» teniendo el conector de Alegra en la sesión. Regla: antes de decir «no se pudo», buscar si un conector lo resuelve (ToolSearch) y usarlo.
- Exportación completa de Alegra (solo lectura, agentes en paralelo con `_save_result_to_file` + jq): 1.926 ítems, 2.147 facturas (1.036 de Farmagenéricos, 1.111 de Farmahub Ambala), 33 notas crédito, 267 contactos, 2.379 pagos recibidos, 244 egresos, 465 ajustes, 139 turnos POS, bancos, resoluciones y configuración. Sin movimientos en Alegra después del 09/11/2026. Regenta en producción tiene las 1.036 ventas de Farmagenéricos y sus 33 notas, total $591.131.030 al peso.
- `scripts/alegra-a-migracion.mjs` convierte la exportación al formato MIG_DIR (y el archivo de la consola). Los datos van fuera del repositorio.
- La suite llevaba sin correr con datos reales desde el 17/11 y se había quedado atrás de dos reglas posteriores: los inactivos con saldo no entran (auditoría 17/11) y lo facturado en Alegra es neto de las notas crédito (11/11). Además tenía fijas las cifras del 09/11. Corregida: espera esas reglas y calcula las cifras desde el archivo. 73/73, 3 de 3 veces.
- De los datos reales: un contacto que en Alegra solo es «proveedor» (INVERSIONES AMADO) también compra, así que el convertidor lo incluye como cliente. Además, Alegra tiene a DISTRIBUIDORA ROMA repetida con el mismo NIT y se deja una.

## 18/12/2026 · Auditoría: la CSP de YouTube dejó la caja sin imprimir
- Añadir `frame-src` a la CSP sustituye a `default-src` para TODOS los iframes: con solo YouTube, el navegador bloqueó el
  iframe propio con el que la caja imprime la tirilla y el visor de la factura del proveedor. Regla: al tocar la CSP,
  `'self'` se queda en cada directiva que lo necesite, y antes del push corren caja.mjs y facturacion.mjs (las dos lo
  detectan por «sin errores de JavaScript»).
- Regla de Oscar (17-18/12): la web, la demo, los correos y Regenta IA no nombran a Farmagenéricos, ni el Plan Socio, ni
  proveedores de medicamentos. auditoria.mjs lo vigila en cada página pública (PROHIBIDOS). La demo es parte de la web.
- Un `error.tsx` en (app) o en la raíz hizo volver el React 418 (4 de 100 visitas); `global-error.tsx` solo, 0 de 200.
  Para el error en español basta global-error: Next siempre lo monta y no cambia el árbol.

## 19/12/2026 · QA diaria: gestion se caía por el JSON-LD del vídeo (la suite no corrió el 18/12)
- El VideoObject de la portada (a8e2e83, 18/12) añadió un segundo `<script type="application/ld+json">` y gestion.mjs
  leía `locator(...).textContent()` en modo estricto: «resolved to 2 elements» y la suite se caía entera en la portada,
  escondiendo sus otras 85 comprobaciones. Corregida: lee todos los bloques (`allTextContents`), exige que cada uno sea
  JSON válido y busca los tipos en el conjunto (portada y guías). 90/90.
- Regla: un cambio en las páginas públicas (datos estructurados, vídeos, terceros) corre antes del push gestion.mjs y
  auditoria.mjs, no solo la suite del tema. Y en las pruebas, nunca `textContent()` sobre un selector que puede repetirse.
- turnos.mjs: 4 de 48 vueltas el primer F9 de la primera venta (≈1 s después de cargar /caja) no abrió el cobro; un
  segundo F9 sí. Los 4 fallos, en las 12 primeras vueltas; 0 de 36 después, también con sondas de navegación, de foco y
  de estado del botón (el botón estaba activo y sin diálogos abiertos). Sin causa demostrada no se toca la caja. Si
  vuelve: medir si la caja se vuelve a montar (las líneas vuelven del almacenamiento local, `cobrando` no) en el primer
  segundo tras cargar.

## 19/12/2026 · Vídeo de alertas INVIMA en la portada (sesión paralela)
- Otra sesión subió el mismo vídeo a main mientras trabajaba: antes de empezar un cambio en la web, `git fetch` y mirar origin/main para no duplicar. Se fusionó en una sola entrada (`alertas`) con lo mejor de ambas.
- e2e en local: el servidor necesita `REGENTA_SESSION_SECRET`, `REGENTA_DEMO=1` y `REGENTA_DEMO_SIN_LIMITES=1`, y la base recién sembrada antes de cada corrida. `ia.mjs` no pasa sin red ni clave de IA (entorno, no código).
