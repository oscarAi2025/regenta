# Regenta Market Suite — plan (09/12/2026)

> Petición de Oscar (09/12/2026): «meterlo como suite de marketing en Regenta, que las droguerías vendan, tengan su
> ecommerce, ofertas, promos». Se descarta montarlo sobre Clawder (Codester): es un generador de apps por prompts para
> programadores, con otro servidor y otra base de datos, cobro con Stripe y gasto de IA/E2B por uso. La suite se construye
> dentro de Regenta, sobre lo que ya existe: catálogo, stock por lotes (FEFO), precios, clientes, pedidos, domicilios,
> cobro y factura DIAN.

## 1. Qué es (en una frase para el cliente)

**Tu droguería vende por internet y por WhatsApp con el mismo inventario, los mismos precios y la misma factura de
Regenta, sin montar nada.** Activas la tienda, eliges qué se ve y empiezas a recibir pedidos.

## 2. Marco legal que manda el diseño (verificado en la fuente, 09/12/2026)

Fuente: Resolución 1896 de 2023 del Ministerio de Salud (deroga la Resolución 4320 de 2004),
[normograma MinTIC](https://normograma.mintic.gov.co/docs/pdf/resolucion_minsaludps_1896_2023.pdf); Decreto 780 de 2016,
art. 2.5.3.10.3 (dispensación) y Concepto MinSalud 135321 de 2022 sobre domicilios,
[normograma Supersalud](https://normograma.supersalud.gov.co/compilacion/docs/concepto_minsaludps_0135321_2022.htm).
Antes de abrir a clientes, revisión de un abogado sanitario (riesgo regulatorio = riesgo de la droguería y de Regenta).

| Regla | Consecuencia en el producto |
|---|---|
| Venta digital de **venta libre**: solo foto de la cara principal, n.º de registro sanitario y precio en pesos, sin indicaciones (art. 26) | Ficha de producto cerrada: foto + nombre + registro INVIMA + precio. Sin campo de «para qué sirve» ni textos libres de la droguería. |
| Venta digital de **fórmula médica**: solo como resultado de búsqueda activa, sin indicaciones ni beneficios (art. 25); prohibido promocionarlos (art. 7 par. 1) y su publicidad solo va a prescriptores (art. 10) | Productos con `requiere_formula` no salen en portada, categorías, ofertas ni campañas; solo aparecen al buscarlos por nombre y piden adjuntar la fórmula. `control_especial` **no se vende online** (nunca visibles). |
| Promociones de venta libre: solo empaque con contenido adicional, cupones o mensajes de ahorro en el empaque, elementos para administrar el producto y recordatorios de marca (art. 7); temporales y con condiciones claras (art. 6); prohibidos incentivos en dinero o especie (art. 7 par. 3) | El motor de promos **no ofrece 2x1, regalos ni puntos canjeables en medicamentos**. En medicamentos: precio rebajado temporal con fechas y condiciones visibles, y cupón. Los regalos/combos/2x1 solo para productos que no son medicamento (cosmética, aseo, bebé, suplementos con su marco propio). |
| Redes sociales y mensajería: solo canales oficiales del establecimiento minorista (art. 17 num. 6) | Las campañas salen del WhatsApp oficial de la droguería, no de terceros ni influenciadores. |
| Datos de contacto del vendedor y enlace a la Entidad Territorial de Salud (art. 24) | Pie fijo de la tienda: razón social, NIT, dirección, teléfono, director técnico y enlace a la secretaría de salud del municipio (dato que la droguería elige de una lista). |
| Dispensación con información sobre el uso adecuado, también a domicilio (Decreto 780, art. 2.5.3.10.3; Concepto 135321/2022) | Cada entrega lleva la hoja de dispensación (impresa o por WhatsApp) y queda trazada: quién entregó, cuándo y a quién. |
| Datos personales (Ley 1581 de 2012) | Consentimiento expreso para mensajes de promoción; baja con una palabra («SALIR»). |

Pendiente de verificar antes de la fase 2: obligación de **comunicar al Invima** las promociones/publicidad propias
(art. 8 y 18; los comercializadores pueden replicar la del titular sin comunicarla, art. 18 par. 2) y Estatuto del
Consumidor (Ley 1480 de 2011) para comercio electrónico: información mínima, derecho de retracto y sus excepciones.

## 3. Módulos

### Fase 1 — Tienda conectada (MVP, lo que vende el módulo)
- [ ] **Tienda por droguería** en `nombre.regenta.pro` (subdominio de regenta.pro, sin coste extra de hosting en Netlify) y dominio propio opcional después.
- [ ] Catálogo que sale solo de Regenta: solo productos activos, con stock > 0 y no vencidos; precio del catálogo; agotado = no se muestra.
- [ ] Reglas legales de la tabla anterior aplicadas por código, no por voluntad del cliente (venta libre / fórmula / control especial).
- [ ] Ficha con foto (banco de fotos del maestro de productos + subida propia), registro INVIMA y precio.
- [ ] Carrito → **pedido** que entra en Regenta como los pedidos actuales (`/api/pedidos`) con estado *Web*: aviso en el panel y al WhatsApp de la droguería.
- [ ] Entrega: recoger en tienda o domicilio (zonas y valor del domicilio que fija la droguería); usa los domicilios del mostrador (032).
- [ ] Pago: contra entrega (efectivo/datáfono), transferencia o QR propio de la droguería; en la fase 1 **el dinero nunca pasa por Regenta**.
- [ ] Al cobrar el pedido: factura electrónica DIAN o POS automático y descuento de stock por lotes (FEFO). Este es el diferencial frente a cualquier tienda genérica.
- [ ] Panel *Tienda* en Regenta: activar/pausar, logo, colores (2), horario, zonas de domicilio, qué categorías se ven, texto de bienvenida.
- [ ] SEO local de cada tienda: título «Droguería X en Municipio», datos estructurados `Pharmacy` con dirección y horario, sitemap; nunca indicaciones de medicamentos.
- [ ] Pruebas: unitarias de las reglas legales (un producto con fórmula nunca sale en portada ni en ofertas; control especial nunca visible), e2e de pedido → cobro → factura, y aislamiento entre droguerías (la tienda A jamás ve datos de B).

### Fase 2 — Ofertas y promociones
- [ ] Ofertas con fecha de inicio y fin, condiciones visibles y tope de unidades; precio tachado + precio oferta.
- [ ] Cupones (código o enlace) con uso máximo y fecha.
- [ ] Combos, 2x1 y regalos **solo en productos que no son medicamento** (validación por categoría/registro).
- [ ] Destacados y «lo más vendido» (solo venta libre y no medicamentos).
- [ ] Sugerencia de ofertas por IA con datos de Regenta: productos que se vencen pronto (salida antes del vencimiento), sobrestock y baja rotación. La IA propone; la droguería aprueba.

### Fase 3 — Marketing (la «suite»)
- [ ] Base de clientes con consentimiento (Ley 1581) a partir de las ventas de caja y de la tienda.
- [ ] Campañas por WhatsApp desde el número oficial de la droguería: oferta de la semana, recordatorio de recompra de tratamientos crónicos (solo «te toca reponer», sin promoción de fórmula), cumpleaños.
- [ ] Enlace y QR de la tienda para el mostrador, bolsas y redes de la droguería.
- [ ] Métricas en una pantalla: visitas, pedidos, ventas de la tienda, ticket medio, ofertas que funcionan.

### Fase 4 — Pago en línea (cuando lo pida el mercado)
- [ ] Pasarela de la propia droguería (Bold o Wompi, con sus llaves y a su nombre): el dinero va directo a la droguería; Regenta solo recibe la confirmación por webhook firmado.
- [ ] Más adelante, si hay volumen: canal hacia Rappi y similares.

## 4. Precio (decisión de Oscar)

Propuesta a decidir: complemento mensual sobre cualquier plan, o incluido en Pro y Socio y de pago en Esencial
(mismo criterio que se usó con Control Especial). Coste para Regenta casi nulo (mismo Netlify y Supabase; IA solo en las
sugerencias de ofertas, con tope). Referencias de hoy: Esencial $89.900 y Pro $139.900 al mes (`src/lib/planes.ts`).

## 5. Riesgos y cómo se cubren

- **Regulatorio**: reglas por código (tabla 2) + revisión de abogado sanitario antes de abrir a clientes.
- **Errores visibles al cliente final**: la tienda nunca muestra precio o stock que no sea el de Regenta en ese momento; si algo falla, «Escríbenos por WhatsApp» en lugar de error.
- **Rendimiento**: páginas de la tienda en caché con invalidación al cambiar precio o stock.
- **Fraude/pedidos falsos**: confirmación por WhatsApp antes de despachar y límite de pedidos por número.

## 6. Orden de trabajo propuesto

1. Revisión legal (abogado) sobre la tabla 2 y lo pendiente de verificar. 
2. Fase 1 completa, piloto con una droguería real (CASTHER, primer cliente, si acepta) y medir. Farmagenéricos no sirve de piloto: es distribuidor mayorista, no vende al público.
3. Fase 2 y 3 según el uso real del piloto.
4. Fase 4 cuando un cliente lo pida.
