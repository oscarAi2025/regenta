# Auditoría de Regenta · 18/12/2026

Rama: `auditoria-2026-12-18-regenta` (NO publicada: main despliega solo). Producción revisada en solo lectura; nada se
escribió en Supabase ni se emitió nada a la DIAN; sin gasto en APIs de pago (Regenta IA no se llamó).

## 1. Web pública en producción (regenta.pro)

| Comprobación | Resultado |
|---|---|
| 47 URLs del sitemap | 47 × 200 (0,2–0,9 s) |
| 69 enlaces internos distintos | todos 200 (/inicio da 307 a la entrada, correcto) |
| Títulos | 29–59 caracteres, sin duplicados |
| Descripciones | 125–160 caracteres (ninguna pasa de 160) |
| Canonical | 1 por página |
| Precios | coherentes en todas las páginas: Esencial $89.900, Pro $139.900, pago anual $74.917 / $116.583 |
| «Plan Socio» | no aparece en ninguna página pública |
| Nombres de proveedores de medicamentos | ninguno en la web |
| **«Farmagenéricos»** | **en las 47 páginas**: firma «by Farmagenéricos Colombia» del logotipo, pie legal, JSON-LD (Organization/publisher/autor de las guías), portada («Respaldado por Farmagenéricos Colombia…»), Por qué Regenta, privacidad, eliminar cuenta, formulario de demo, correos y el chat de Regenta IA (por `content/paginas.ts`) → **corregido en la rama** |
| Demo | /demo responde 200 y entra con los 3 usuarios (probado en local: 369 pantallas por rol, 0 fallos) |
| Enlaces externos (INVIMA, DIAN, G2, Capterra…) | no comprobables desde este entorno (el proxy los bloquea) |

## 2. Endpoints sin sesión (producción)

124 rutas de `src/app/api`, cada una con GET y POST sin cookie: protegidas → 401/405, sin datos. Públicas responden
400 con mensaje en español ante datos vacíos (acceso, activar, prueba, demo, pagos, restablecer…). Ninguna 500.
`/api/calentar` es público y devuelve tiempos de la base (sin datos de clientes; aceptable). `/api/pagos/wompi` responde
503 «Wompi no configurado» (Wompi no está activo en producción).
Revisión de código: las rutas que usan `sinRLS` filtran todas por `empresa_id` de la sesión (ventas, reenviar DIAN,
costos, XML, compras). En local, `endpoints.mjs`: 2.864 comprobaciones (sin sesión, otro sitio, rol equivocado, datos
basura) → 0 fallos.

## 3. Errores encontrados

| ID | Sev. | Fallo | Estado |
|---|---|---|---|
| A-01 | **P0** | **La caja no imprime en producción desde hoy 07:30.** El commit a8e2e83 (vídeos de YouTube) puso `frame-src https://www.youtube-nocookie.com` en la CSP; sin `'self'` el navegador bloquea el iframe oculto con el que la caja imprime la tirilla (/tiquete) y el visor de la factura del proveedor en Compras. Lo destaparon caja.mjs (3 fallos) y facturacion.mjs. | Corregido en la rama (`frame-src 'self' https://www.youtube-nocookie.com`). **Hay que publicarlo hoy.** |
| A-02 | P1 | «Farmagenéricos» en toda la web, correos, panel (firma del menú) y chat de Regenta IA. | Corregido: firma «by IA DEV Investments»; pie, privacidad y formularios con IA DEV INVESTIMENTS COLOMBIA S.A.S.; JSON-LD «Regenta» + legalName; guías «Equipo de Regenta»; textos de venta sin el nombre. |
| A-03 | P1 | En la **demo pública** salía «Se te están acabando productos: pídelos a Farmagenéricos», el botón «Pedir a Farmagenéricos» y la casilla en Mi droguería. | Corregido: en la demo no aparece; en clientes reales sigue igual (prueba e2e ampliada, 21/21). |
| A-04 | P1 | Regenta IA no tenía regla para no nombrar a la empresa que la hace ni a proveedores. | Corregido: dos reglas nuevas en «Confidencialidad» (`src/lib/ia/conocimiento.ts`). |
| A-05 | P1 | Sin página de error propia: si una pantalla falla en el servidor, Next.js muestra «Application error: a server-side exception has occurred…» en inglés. | Corregido con `src/app/global-error.tsx` (español, «Intentar de nuevo» y código para soporte). Comprobado apagando la base: sale la página nueva. Un `error.tsx` por grupo hacía volver el React 418 (4 de 100 visitas) y se descartó; con solo global-error: 0 de 200. |
| A-06 | P2 | Constantes del Plan Socio (`SOCIO`, `precioSocio`) sin uso en el código. | Eliminadas; quedan solo los topes del plan «socio» para CASTHER, que lo tiene asignado. |
| A-07 | P2 | 404 solo ofrecía «Ir al inicio» y «Ver ventas» (llevan a la entrada a un visitante). | Añadido «Conocer Regenta» (portada). |
| A-08 | P1 | **Demo pública con proveedores de prueba**: «Proveedor verificación 041 657246» (2 compras) y «SyD Colombia S.A.» (NIT 802006087), visibles en Proveedores/Compras de la demo. | **Pendiente** (producción: no escribo). SQL propuesto abajo. |
| A-09 | P1 | Correo de contacto `gerencia@farmagenericoscolombia.com` en el pie de todas las páginas, correos, privacidad y JSON-LD. | **Pendiente**: hola@regenta.pro solo envía (Resend); no consta buzón que reciba. Cuando exista, cambiar `CORREO` en `src/lib/sitio.ts` (una línea). |
| A-10 | P2 | Ficha de G2 con dirección `g2.com/products/farmagenericos-colombia-regenta` (pie y sameAs). | **Pendiente**: el «slug» y el nombre del vendedor se cambian en G2. |
| A-11 | P2 | Guía PDF y vídeo formativo (/manual) llevan «by Farmagenéricos Colombia» y el correo. | Scripts corregidos (`scripts/guia`); **pendiente regenerar** PDF y vídeo (necesita recapturar). |
| A-12 | P2 | CASTHER (plan «socio») ve «Socio» como nombre de plan en Mi droguería. | Pendiente de decisión: pasarlo a «Pro» en la consola (mismos topes). |
| A-13 | P3 | Supabase: 29 funciones con `search_path` mutable (WARN) y 17 tablas con RLS sin políticas (INFO, cierre total intencionado). | Pendiente, sin riesgo inmediato. |

SQL propuesto para A-08 (lo aplica Oscar en Supabase; renombra, no borra, para no romper las 2 compras de la demo):
```sql
update proveedores set nombre = 'Distribuidora Ejemplo S.A.S.', nit = null
 where empresa_id = '10000000-0000-4000-8000-00000000000a' and nombre in ('Proveedor verificación 041 657246', 'SyD Colombia S.A.');
```
(Si chocan por nombre único, usar «Distribuidora Ejemplo 1» y «Distribuidora Ejemplo 2».)

## 4. Pruebas en local (Postgres 16 en :5433, `next start` en :4500)

- `npm ci`, `npm run typecheck`, `npm run build`: limpios.
- `npm test`: 126 + 76 en verde.
- e2e: auditoria 369 pantallas / 0 fallos (con la nueva comprobación de nombres prohibidos en toda la web pública),
  endpoints 2.864 / 0, caja 48/0, facturacion 28/0, prueba 34/0, pagos 39/0, admin 134/0, web-embudo 12/0,
  pedido-farmagenericos 21/0.
- Sonda React 418 (10 pantallas × 2 roles): 0 de 200 con los cambios finales.
- No corridas: ia.mjs (necesita la llave real de Anthropic: gasto) y gestion.mjs (recursos externos bloqueados en este
  entorno, ver lessons 04/12).

## 5. Para publicar
1. Revisar la rama y fusionar a main (A-01 es urgente: la impresión de tirillas está caída en producción).
2. Aplicar el SQL de A-08.
3. Decidir A-09 (buzón en regenta.pro), A-10 (G2), A-11 (regenerar guía y vídeo) y A-12 (plan de CASTHER).
