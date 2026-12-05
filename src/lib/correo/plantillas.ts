// Plantillas de correo de Regenta: HTML con tablas y estilos en línea (lo que leen bien Gmail, Outlook y el celular)
// y versión de texto. Transaccionales: siempre se envían. Comerciales: solo con autorización y con enlace de baja.
import { SITIO, WHATSAPP, CORREO, TELEFONO } from "../sitio";
import { pesos } from "../formato";
import { GARANTIA_DIAS } from "../oferta";

export type Correo = { asunto: string; html: string; texto: string; previa: string };
type Datos = Record<string, string | number | null | undefined>;

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = (ruta: string, campana: string) => `${SITIO}${ruta}${ruta.includes("?") ? "&" : "?"}utm_source=correo&utm_medium=email&utm_campaign=${campana}`;
const wa = (t: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const primer = (n: unknown) => esc(String(n ?? "").trim().split(/\s+/)[0] || "");
/** «Hola María» o «Hola» si no hay nombre (nunca «Hola ,»). */
const hola = (n: unknown) => (primer(n) ? `Hola ${primer(n)}` : "Hola");
const txt = (v: unknown, otro = "") => (v === undefined || v === null || v === "" ? otro : String(v));
const PERIODO: Record<string, string> = { mes: "mensual", anio: "anual" };
const enlace = (v: unknown) => (/^https:\/\//.test(String(v ?? "")) || String(v ?? "").startsWith(SITIO) ? String(v) : `${SITIO}/entrar`);

/** Marco común: logo en texto, contenido, botón, firma y pie legal (con baja si es comercial). */
function marco(o: { previa: string; titulo: string; parrafos: string[]; boton?: { texto: string; href: string }; despues?: string[]; baja?: string }) {
  const p = (t: string) => `<p style="margin:0 0 16px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#1f3442">${t}</p>`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.titulo)}</title></head>
<body style="margin:0;padding:0;background:#eef3f2">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.previa)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#0b1f33;padding:20px 28px"><span style="font:bold 24px Arial,Helvetica,sans-serif;color:#ffffff">Regenta</span><span style="font:12px Arial,Helvetica,sans-serif;color:#5eead4;padding-left:8px">Facturación e IA para el sector farmacéutico</span></td></tr>
<tr><td style="padding:32px 28px 8px">
<h1 style="margin:0 0 20px;font:bold 26px/1.2 Arial,Helvetica,sans-serif;color:#0b1f33">${esc(o.titulo)}</h1>
${o.parrafos.map(p).join("\n")}
${o.boton ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="background:#fbbf24;border-radius:12px"><a href="${esc(o.boton.href)}" style="display:inline-block;padding:14px 26px;font:bold 16px Arial,Helvetica,sans-serif;color:#0b1f33;text-decoration:none">${esc(o.boton.texto)}</a></td></tr></table>` : ""}
${(o.despues ?? []).map(p).join("\n")}
${p(`¿Dudas? Responde este correo o escríbenos por <a href="${esc(wa("Hola, tengo una pregunta sobre Regenta."))}" style="color:#0f766e">WhatsApp ${esc(TELEFONO)}</a>.`)}
${p("El equipo de Regenta · Farmagenéricos Colombia")}
</td></tr>
<tr><td style="padding:20px 28px;background:#f6f9f8;font:12px/1.5 Arial,Helvetica,sans-serif;color:#5b6d75">
Regenta es un producto de Farmagenéricos Colombia, establecimiento de IA DEV INVESTIMENTS COLOMBIA S.A.S., NIT 901.845.370-5, Ibagué, Tolima. ${esc(CORREO)}.<br>
Tratamos tus datos según la Ley 1581 de 2012: <a href="${SITIO}/privacidad" style="color:#5b6d75">política de datos</a>.${o.baja ? `<br>¿No quieres recibir más correos como este? <a href="${esc(o.baja)}" style="color:#5b6d75">Darte de baja</a>.` : ""}
</td></tr></table></td></tr></table></body></html>`;
  const quitar = (t: string) => t.replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, "$2 ($1)").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
  const texto = [o.titulo, "", ...o.parrafos.map(quitar), ...(o.boton ? [`${o.boton.texto}: ${o.boton.href}`, ""] : []), ...(o.despues ?? []).map(quitar),
    `¿Dudas? Responde este correo o escríbenos por WhatsApp ${TELEFONO}.`, "El equipo de Regenta · Farmagenéricos Colombia", "",
    "Regenta es un producto de Farmagenéricos Colombia (IA DEV INVESTIMENTS COLOMBIA S.A.S., NIT 901.845.370-5), Ibagué, Tolima.",
    ...(o.baja ? [`Darte de baja: ${o.baja}`] : [])].join("\n");
  return { html, texto, previa: o.previa };
}


// ── Aviso interno para la gerencia: cada evento de un cliente (demo, registro, pago, DIAN…) llega también a tu correo.
// Nunca lleva enlaces de acceso ni llaves (se quitan al encolar).
export const EVENTOS: Record<string, string> = {
  solicitud_recibida: "Nueva solicitud de demo", pago_iniciado: "Alguien empezó a contratar", invitacion: "Nueva cuenta o usuario invitado",
  bienvenida: "Cuenta activada: ya creó su contraseña", restablecer: "Pidió restablecer su contraseña", pago_aprobado: "Pago aprobado",
  pago_qr: "Orden por QR: confirma el pago en la consola", pago_rechazado: "Pago rechazado", renovacion_fallida: "Falló el cobro de una renovación",
  pago_abandonado: "Pago abandonado: llámalo",
  pago_qr_recordatorio_1: "QR sin confirmar hace 2 h: revisa la cuenta y llámalo", pago_qr_recordatorio_2: "QR sin confirmar hace 1 día: llámalo hoy",
  pago_qr_recordatorio_3: "QR sin confirmar hace 3 días: último correo al cliente", pago_abandonado_2: "Pago abandonado hace 1 día: segundo correo, llámalo", renovacion_proxima: "Renovación próxima", renovacion_vencida: "Plan vencido sin renovar",
  cuenta_suspendida: "Cuenta suspendida", cuenta_por_suspender: "Cuenta por suspender", habilitado: "Habilitado ante la DIAN",
  renovacion_cancelada: "Canceló la renovación automática", plan_cambiado: "Cambio de plan", cupo_documentos: "Cliente al 90 % de su cupo de documentos",
  cargo_documentos: "Cargo por documentos adicionales", resolucion_por_vencer: "Numeración DIAN por vencer o agotarse", documento_rechazado: "La DIAN rechazó un documento", soporte_pendiente: "Compras sin documento soporte",
  anexo13_pendiente: "Informe mensual de control especial (Anexo 13) pendiente",
  prueba_bienvenida: "Empezó su prueba gratis con su droguería: llámalo hoy", prueba_por_terminar: "Prueba gratis por terminar: llámalo para cerrar",
  prueba_terminada: "Terminó la prueba gratis sin pagar: cuenta en modo consulta", demo_vuelve: "Volvió a la demo: llámalo ahora",
  embudo_1: "Embudo: toca el correo 1 (día 1)", embudo_2: "Embudo: toca el correo 2 (día 3)", embudo_3: "Embudo: toca el correo 3 (día 6)",
  embudo_4: "Embudo: toca el correo 4 (día 10)", embudo_5: "Embudo: toca el correo 5 (día 15)",
};
const ETIQUETAS: Record<string, string> = {
  nombre: "Nombre", drogueria: "Droguería", empresa: "Empresa", ciudad: "Ciudad", telefono: "Celular", email: "Correo", cajas: "Cajas", mensaje: "Mensaje",
  origen: "Origen", acepta_correos: "Acepta correos", plan: "Plan", periodo: "Periodo", monto: "Monto", proveedor: "Medio de pago", nit: "NIT",
  referencia: "Referencia", vence: "Vence", documento: "Documento", prefijo: "Prefijo", motivo: "Motivo", mes: "Mes", documentos: "Documentos",
  cupo: "Cupo", hasta: "Prueba hasta", visitas: "Visitas a la demo", historial: "Visitas anteriores", ahora: "Ahora", para: "Correo del cliente", horas: "Horas esperando", empresa_id: "Id de empresa",
};
function avisoInterno(d: Datos): Correo {
  const titulo = EVENTOS[txt(d.evento)] ?? txt(d.evento, "Evento");
  const quien = txt(d.empresa) || txt(d.drogueria) || txt(d.nombre) || txt(d.para);
  const filas = Object.entries(d).filter(([k, v]) => !["evento", "baja", "plan_id", "titular", "enlace", "llave", "token", "clave"].includes(k) && v !== null && v !== undefined && v !== "")
    .map(([k, v]) => [ETIQUETAS[k] ?? k, k === "monto" && !isNaN(Number(v)) ? pesos(Number(v)) : k === "periodo" ? (PERIODO[String(v)] ?? String(v)) : String(v)]);
  const tel = String(d.telefono ?? "").replace(/\D/g, "");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title></head><body style="margin:0;padding:16px;background:#eef3f2;font:15px/1.5 Arial,Helvetica,sans-serif;color:#1f3442">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px"><tr><td style="background:#0b1f33;color:#fff;padding:14px 20px;font-weight:bold">Regenta · aviso interno</td></tr>
<tr><td style="padding:20px"><h1 style="margin:0 0 4px;font-size:22px;color:#0b1f33">${esc(titulo)}</h1><p style="margin:0 0 16px;color:#5b6d75">${esc(quien)}</p>
<table role="presentation" cellpadding="6" cellspacing="0" style="width:100%;border-collapse:collapse">${filas.map(([k, v]) => `<tr><td style="color:#5b6d75;border-bottom:1px solid #e5ecea;width:40%">${esc(k)}</td><td style="border-bottom:1px solid #e5ecea"><b>${esc(v)}</b></td></tr>`).join("")}</table>
<p style="margin:20px 0 0"><a href="${SITIO}/admin" style="color:#0f766e;font-weight:bold">Abrir la consola</a>${tel.length >= 10 ? ` · <a href="https://wa.me/${tel.length === 10 ? "57" + tel : tel}" style="color:#0f766e;font-weight:bold">Escribirle por WhatsApp</a>` : ""}</p></td></tr></table></body></html>`;
  const texto = [titulo, quien, "", ...filas.map(([k, v]) => `${k}: ${v}`), "", `Consola: ${SITIO}/admin`].join("\n");
  return { asunto: `Regenta · ${titulo}${quien ? `: ${quien}` : ""}`, html, texto, previa: quien || titulo };
}

export const PLANTILLAS = {
  aviso_interno: avisoInterno,
  // ── Transaccionales
  invitacion: (d: Datos): Correo => ({ asunto: `Activa tu cuenta de Regenta${d.empresa ? ` para ${d.empresa}` : ""}`, ...marco({
    previa: "Crea tu contraseña y empieza a facturar.", titulo: `${hola(d.nombre)}, tu cuenta está lista`,
    parrafos: [`Te creamos un usuario en Regenta${d.empresa ? ` para <b>${esc(d.empresa)}</b>` : ""}. Solo falta que crees tu contraseña.`],
    boton: { texto: "Crear mi contraseña", href: enlace(d.enlace) },
    despues: ["El enlace vence en 7 días y sirve una sola vez. Si vence, ábrelo igual y pide uno nuevo con un clic."] }) }),

  restablecer: (d: Datos): Correo => ({ asunto: "Tu enlace para crear una contraseña nueva", ...marco({
    previa: "Crea una contraseña nueva para Regenta.", titulo: hola(d.nombre),
    parrafos: ["Pediste una contraseña nueva para entrar a Regenta. Créala con este enlace:"],
    boton: { texto: "Crear contraseña nueva", href: enlace(d.enlace) },
    despues: ["El enlace vence en 1 hora y sirve una sola vez. Si se vence, pide otro desde «¿Olvidaste tu contraseña?» en la página de entrar. Si no lo pediste tú, avísanos."] }) }),

  bienvenida: (d: Datos): Correo => ({ asunto: "Bienvenido a Regenta: tus primeros 3 pasos", ...marco({
    previa: "Carga tus productos y haz tu primera venta hoy.", titulo: primer(d.nombre) ? `¡Bienvenido, ${primer(d.nombre)}!` : "¡Bienvenido a Regenta!",
    parrafos: [`Tu cuenta${d.empresa ? ` de <b>${esc(d.empresa)}</b>` : ""} ya está activa. Así empiezas hoy mismo:`,
      "<b>1.</b> Carga tus productos desde Excel o búscalos en el catálogo de casi 10.000 productos.",
      "<b>2.</b> Recibe tu inventario por lote y fecha de vencimiento.",
      "<b>3.</b> Cuando quede lista tu habilitación ante la DIAN (te avisamos por correo), abre la caja y haz tu primera venta con POS o factura electrónica."],
    boton: { texto: "Entrar a Regenta", href: url("/entrar", "bienvenida") },
    despues: ["Si quieres, te acompañamos por WhatsApp en la primera venta."] }) }),

  solicitud_recibida: (d: Datos): Correo => ({ asunto: "Recibimos tu solicitud de demostración de Regenta", ...marco({
    previa: "Te escribimos al celular para agendarla.", titulo: primer(d.nombre) ? `Gracias, ${primer(d.nombre)}` : "Gracias",
    parrafos: [`Recibimos tu solicitud para conocer Regenta${d.drogueria ? ` en <b>${esc(d.drogueria)}</b>` : ""}. Te escribimos al celular para agendar la demostración.`,
      "Si quieres verla ya, entra a la demo: una droguería de ejemplo con 8 semanas de ventas, sin registro."],
    boton: { texto: "Ver la demo ahora", href: url("/entrar", "solicitud") } }) }),

  pago_aprobado: (d: Datos): Correo => ({ asunto: `Pago aprobado: Regenta${d.plan ? ` ${d.plan}` : ""}`, ...marco({
    previa: d.monto ? `Recibimos tu pago de ${pesos(Number(d.monto))}.` : "Recibimos tu pago.", titulo: "¡Pago aprobado!",
    parrafos: [`${hola(d.nombre)}, recibimos tu pago${d.monto ? ` de <b>${pesos(Number(d.monto))}</b>` : ""} por Regenta${d.plan ? ` <b>${esc(d.plan)}</b>` : ""}${d.periodo ? ` (${esc(PERIODO[String(d.periodo)] ?? d.periodo)})` : ""}.`,
      `${d.referencia ? `Referencia: <b>${esc(d.referencia)}</b>.` : ""}${d.vence ? ` Tu periodo pagado va hasta el <b>${esc(d.vence)}</b>.` : ""}`.trim() || "Guarda este correo como constancia.",
      "Si es tu primera contratación, te llega otro correo para crear tu contraseña. Mientras terminamos tu habilitación ante la DIAN ya puedes cargar productos e inventario; te avisamos por correo cuando tu caja emita documentos válidos."],
    boton: { texto: "Entrar a Regenta", href: url("/entrar", "pago") } }) }),

  pago_qr: (d: Datos): Correo => ({ asunto: `Paga tu plan de Regenta con QR${d.monto ? `: ${pesos(Number(d.monto))}` : ""}`, ...marco({
    previa: "Escanea el QR desde la app de tu banco y envíanos el comprobante.", titulo: "Así pagas con QR",
    parrafos: [`${hola(d.nombre)}, para activar Regenta${d.plan ? ` <b>${esc(d.plan)}</b>` : ""}${d.periodo ? ` (${esc(PERIODO[String(d.periodo)] ?? d.periodo)})` : ""} paga${d.monto ? ` <b>${pesos(Number(d.monto))}</b>` : ""} desde la app de tu banco, Nequi o Daviplata:`,
      `<b>1.</b> Abre la página de tu pago y escanea el QR${d.llave ? `, o transfiere a la llave Bre-B <b>${esc(d.llave)}</b>` : ""}${d.titular ? ` (a nombre de ${esc(d.titular)})` : ""}.`,
      `<b>2.</b> Envíanos el comprobante por WhatsApp con tu referencia${d.referencia ? ` <b>${esc(d.referencia)}</b>` : ""}.`,
      "<b>3.</b> Al ver el pago en la cuenta lo confirmamos, te llega el correo de pago aprobado y activamos tu cuenta."],
    boton: { texto: "Ver el QR y el monto", href: enlace(d.enlace) } }) }),

  pago_rechazado: (d: Datos): Correo => ({ asunto: "Tu pago de Regenta no se aprobó", ...marco({
    previa: "No se cobró nada. Puedes intentarlo con otro medio.", titulo: "El pago no se aprobó",
    parrafos: [`${hola(d.nombre)}, el banco no aprobó tu pago de Regenta${d.plan ? ` ${esc(d.plan)}` : ""}. No se cobró nada.`, "Puedes intentarlo con otro medio: tarjeta, PSE, Nequi o QR Bancolombia."],
    boton: { texto: "Intentar de nuevo", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}`, "pago_rechazado") } }) }),

  renovacion_fallida: (d: Datos): Correo => ({ asunto: "No pudimos cobrar la renovación de tu plan de Regenta", ...marco({
    previa: "Tu plan sigue activo; revisa tu tarjeta.", titulo: "Revisa tu tarjeta",
    parrafos: [`${hola(d.nombre)}, el banco no aprobó el cobro de la renovación de tu plan Regenta${d.plan ? ` ${esc(d.plan)}` : ""} con tarjeta. Tu plan sigue activo${d.vence ? ` hasta el <b>${esc(String(d.vence))}</b>` : ""} y Stripe volverá a intentar el cobro en los próximos días.`,
      "Si la tarjeta venció o prefieres pagar por QR Bancolombia, PSE o Nequi, renueva con otro medio: la renovación con la tarjeta anterior se cancela sola y no se cobra dos veces."],
    boton: { texto: "Renovar con otro medio", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}`, "renovacion_fallida") } }) }),

  pago_abandonado: (d: Datos): Correo => ({ asunto: "¿Te ayudamos a terminar tu contratación?", ...marco({
    previa: "Tu plan te está esperando.", titulo: hola(d.nombre),
    parrafos: [`Empezaste a contratar Regenta${d.plan ? ` ${esc(d.plan)}` : ""} pero el pago no se completó. Si tuviste algún problema, respóndenos y lo resolvemos.`],
    boton: { texto: "Terminar la contratación", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}`, "pago_abandonado") } }) }),

  // ── Recuperación de pagos (recuperar-pagos.ts): una orden abierta es un cliente que ya decidió comprar.
  pago_qr_recordatorio_1: (d: Datos): Correo => ({ asunto: "¿Pudiste pagar tu plan de Regenta?", ...marco({
    previa: "Si ya pagaste, envíanos el comprobante y activamos tu cuenta hoy.", titulo: `${hola(d.nombre)}, tu orden sigue abierta`,
    parrafos: [`Pediste pagar Regenta${d.plan ? ` <b>${esc(d.plan)}</b>` : ""}${d.monto ? ` por <b>${pesos(Number(d.monto))}</b>` : ""} con QR y todavía no vemos el pago${d.referencia ? ` de la referencia <b>${esc(d.referencia)}</b>` : ""}.`,
      "<b>¿Ya pagaste?</b> Envíanos el comprobante por WhatsApp y activamos tu cuenta en minutos.",
      "<b>¿Aún no?</b> El QR y el monto siguen en tu página de pago. Si prefieres tarjeta, PSE o Nequi, tu cuenta se activa sola al instante."],
    boton: { texto: "Ya pagué: enviar comprobante", href: wa(`Hola, ya pagué Regenta${d.plan ? ` plan ${txt(d.plan)}` : ""} por QR${d.referencia ? `. Referencia ${txt(d.referencia)}` : ""}. Te envío el comprobante.`) },
    despues: [`<a href="${esc(enlace(d.enlace))}" style="color:#0f766e;font-weight:bold">Ver el QR y el monto</a> · <a href="${esc(url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "esencial"))}`, "qr_recordatorio"))}" style="color:#0f766e;font-weight:bold">Pagar con tarjeta, PSE o Nequi</a>`] }) }),

  pago_qr_recordatorio_2: (d: Datos): Correo => ({ asunto: "Tu cuenta de Regenta está lista para activarse", ...marco({
    previa: "Solo falta tu pago para empezar a facturar.", titulo: `${hola(d.nombre)}, solo falta tu pago`,
    parrafos: [`Tu cuenta de Regenta${d.empresa ? ` para <b>${esc(d.empresa)}</b>` : ""} está lista: en cuanto vemos el pago${d.monto ? ` de <b>${pesos(Number(d.monto))}</b>` : ""}, la activamos y empiezas a cargar tus productos.`,
      `Te llevas la caja POS con factura electrónica, el certificado digital y la habilitación ante la DIAN incluidos, el control por lote y vencimiento y las alertas del INVIMA. Con <b>garantía de ${GARANTIA_DIAS} días</b>: si no le sirve a tu droguería, te devolvemos lo que pagaste.`,
      "Si ya pagaste por QR, envíanos el comprobante. Si tuviste algún problema con el pago, cuéntanos y lo resolvemos hoy."],
    boton: { texto: "Hablar por WhatsApp", href: wa(`Hola, quiero terminar de activar Regenta${d.referencia ? `. Referencia ${txt(d.referencia)}` : ""}.`) },
    despues: [`<a href="${esc(enlace(d.enlace))}" style="color:#0f766e;font-weight:bold">Ver el QR y el monto</a> · <a href="${esc(url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "esencial"))}`, "qr_recordatorio_2"))}" style="color:#0f766e;font-weight:bold">Pagar con tarjeta, PSE o Nequi</a>`] }) }),

  pago_qr_recordatorio_3: (d: Datos): Correo => ({ asunto: "¿Seguimos con la activación de Regenta?", ...marco({
    previa: "Te ayudamos a terminar en 5 minutos por WhatsApp.", titulo: `${hola(d.nombre)}, ¿lo dejamos para después?`,
    parrafos: [`Tu orden de Regenta${d.plan ? ` <b>${esc(d.plan)}</b>` : ""} sigue abierta y no queremos que pierdas el precio de lanzamiento: lo conservas mientras mantengas tu plan.`,
      "Si algo te frenó (el medio de pago, una duda sobre la DIAN o sobre cómo pasar tus productos), escríbenos: te lo resolvemos en 5 minutos y te dejamos la cuenta funcionando."],
    boton: { texto: "Resolverlo por WhatsApp", href: wa(`Hola, tengo una duda para terminar de contratar Regenta${d.referencia ? `. Referencia ${txt(d.referencia)}` : ""}.`) },
    despues: [`<a href="${esc(enlace(d.enlace))}" style="color:#0f766e;font-weight:bold">Pagar con el QR</a> · <a href="${esc(url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "esencial"))}`, "qr_recordatorio_3"))}" style="color:#0f766e;font-weight:bold">Pagar con tarjeta, PSE o Nequi</a>`] }) }),

  pago_abandonado_2: (d: Datos): Correo => ({ asunto: "Tu plan de Regenta te sigue esperando", ...marco({
    previa: "Paga con QR, Nequi o tarjeta, o te ayudamos por WhatsApp.", titulo: `${hola(d.nombre)}, ¿te ayudamos?`,
    parrafos: [`Ayer empezaste a contratar Regenta${d.plan ? ` <b>${esc(d.plan)}</b>` : ""} y el pago no se completó. Muchas veces es la tarjeta o el banco: puedes pagar también con <b>QR Bancolombia, Nequi, Daviplata o PSE</b>.`,
      `Recuerda que tienes <b>garantía de ${GARANTIA_DIAS} días</b> y que el certificado digital y la habilitación ante la DIAN van incluidos.`],
    boton: { texto: "Terminar la contratación", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}`, "pago_abandonado_2") },
    despues: [`¿Prefieres que te ayudemos? <a href="${esc(wa("Hola, quiero ayuda para terminar de contratar Regenta."))}" style="color:#0f766e;font-weight:bold">Escríbenos por WhatsApp</a> y lo hacemos contigo.`] }) }),

  renovacion_proxima: (d: Datos): Correo => ({ asunto: d.vence ? `Tu plan de Regenta vence el ${d.vence}` : "Tu plan de Regenta vence pronto", ...marco({
    previa: "Renueva en un clic para no interrumpir tu caja.", titulo: "Tu plan vence pronto",
    parrafos: [`${hola(d.nombre)}, el periodo pagado de Regenta${d.plan ? ` ${esc(d.plan)}` : ""}${d.empresa ? ` de <b>${esc(d.empresa)}</b>` : ""} vence ${d.vence ? `el <b>${esc(d.vence)}</b>` : "en pocos días"}.`, "Renuévalo con el medio que prefieras para que tu caja siga facturando sin interrupciones."],
    boton: { texto: "Renovar ahora", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}`, "renovacion") } }) }),

  renovacion_vencida: (d: Datos): Correo => ({ asunto: "Tu plan de Regenta venció: renuévalo hoy", ...marco({
    previa: "Renueva para no interrumpir tu servicio.", titulo: "Tu periodo pagado terminó",
    parrafos: [`${hola(d.nombre)}, el periodo de Regenta${d.plan ? ` ${esc(d.plan)}` : ""}${d.empresa ? ` de <b>${esc(d.empresa)}</b>` : ""} terminó${d.vence ? ` el <b>${esc(d.vence)}</b>` : ""}.`, "Renuévalo hoy para que el servicio no se interrumpa. Si ya pagaste, ignora este correo."],
    boton: { texto: "Renovar ahora", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}`, "renovacion_vencida") } }) }),

  cuenta_suspendida: (d: Datos): Correo => d.impago ? ({ asunto: "Tu cuenta de Regenta está suspendida: renueva y vuelve en minutos", ...marco({
    previa: "Paga tu plan y la cuenta se reactiva sola.", titulo: "Renueva y sigue vendiendo",
    parrafos: [`${hola(d.nombre)}, la cuenta de <b>${esc(txt(d.empresa, "tu droguería"))}</b> en Regenta está suspendida porque el plan venció. Tus datos, inventario y ventas siguen guardados.`,
      "Renueva con tarjeta, PSE, Nequi o QR Bancolombia usando <b>este mismo correo y el NIT de la droguería</b>: al aprobarse el pago la cuenta se reactiva sola, sin esperar a nadie."],
    boton: { texto: "Renovar y reactivar", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "esencial"))}`, "suspendida") },
    despues: ["Mientras tanto la cuenta queda en <b>modo consulta</b>: entra con tu correo y contraseña de siempre para renovar con tus datos ya puestos o descargar tus facturas en XML y una copia completa de tus datos."] }) })
    : ({ asunto: "Tu cuenta de Regenta está suspendida", ...marco({
    previa: "Escríbenos para reactivarla.", titulo: "Tu cuenta está suspendida",
    parrafos: [`${hola(d.nombre)}, la cuenta de <b>${esc(txt(d.empresa, "tu droguería"))}</b> en Regenta está suspendida. Tus datos siguen guardados.`, "Escríbenos por WhatsApp y la reactivamos. Si prefieres una copia completa de tus datos (productos, ventas, clientes y documentos DIAN), pídela por el mismo medio."],
    boton: { texto: "Escribir por WhatsApp", href: wa(`Hola, quiero reactivar la cuenta de ${txt(d.empresa, "mi droguería")} en Regenta.`) } }) }),

  prueba_bienvenida: (d: Datos): Correo => ({ asunto: `Tu prueba gratis de Regenta${d.empresa ? ` para ${d.empresa}` : ""} está lista`, ...marco({
    previa: "14 días con tu droguería, sin tarjeta. Así empiezas hoy.", titulo: primer(d.nombre) ? `${primer(d.nombre)}, tu droguería ya está en Regenta` : "Tu droguería ya está en Regenta",
    parrafos: [`Tienes Regenta Pro completo${d.empresa ? ` para <b>${esc(d.empresa)}</b>` : ""}${d.hasta ? ` hasta el <b>${esc(d.hasta)}</b>` : ""}, sin tarjeta y sin compromiso.`,
      "<b>1.</b> Carga tus productos desde un Excel o búscalos en el catálogo de casi 10.000 productos y pones tu precio.",
      "<b>2.</b> Recibe tu inventario por lote y fecha de vencimiento.",
      "<b>3.</b> Haz ventas de prueba en la caja: salen marcadas como PRUEBA y no van a la DIAN, así sigues facturando con tu programa actual mientras decides.",
      "Si te quedas, activas tu plan y todo lo que cargaste sigue ahí; tramitamos tu habilitación ante la DIAN sin costo adicional."],
    boton: { texto: "Entrar a mi droguería", href: url("/entrar", "prueba_bienvenida") },
    despues: ["¿Quieres que te carguemos los productos? Escríbenos por WhatsApp y lo hacemos contigo."] }) }),

  prueba_por_terminar: (d: Datos): Correo => ({ asunto: `Tu prueba de Regenta termina el ${d.hasta ?? "pronto"}`, ...marco({
    previa: "Activa tu plan y sigue con todo lo que cargaste.", titulo: "Tu prueba gratis termina pronto",
    parrafos: [`${hola(d.nombre)}, la prueba gratis de Regenta${d.empresa ? ` para <b>${esc(d.empresa)}</b>` : ""} termina el <b>${esc(txt(d.hasta, "próximo día"))}</b>.`,
      "Activa tu plan y sigues con tus productos, inventario y usuarios tal como están. Sin permanencia: cancelas cuando quieras."],
    boton: { texto: "Activar mi plan", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}&renovar=1`, "prueba_por_terminar") },
    despues: ["Si aún no te decides, escríbenos y lo vemos juntos con tus productos."] }) }),

  prueba_terminada: (d: Datos): Correo => ({ asunto: "Terminó tu prueba de Regenta: tus datos siguen guardados", ...marco({
    previa: "Activa tu plan y vuelves en minutos con todo lo que cargaste.", titulo: "Terminó tu prueba gratis",
    parrafos: [`${hola(d.nombre)}, terminó la prueba gratis de Regenta${d.empresa ? ` para <b>${esc(d.empresa)}</b>` : ""}. Tus productos, inventario y usuarios siguen guardados.`,
      "Activa tu plan con <b>este mismo correo</b> y la cuenta vuelve sola al aprobarse el pago, con todo lo que cargaste."],
    boton: { texto: "Activar mi plan", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "pro"))}&renovar=1`, "prueba_terminada") },
    despues: ["Mientras tanto la cuenta queda en modo consulta: entra con tu correo y contraseña para activarla o descargar una copia de tus datos."] }) }),

  habilitado: (d: Datos): Correo => ({ asunto: "Ya facturas electrónicamente ante la DIAN con Regenta", ...marco({
    previa: "Tu habilitación quedó lista: tu caja ya emite documentos válidos.", titulo: "¡Habilitación lista!",
    parrafos: [`${hola(d.nombre)}, la facturación electrónica de <b>${esc(txt(d.empresa, "tu droguería"))}</b> quedó habilitada ante la DIAN. Desde ya, cada venta sale con su documento electrónico válido (tiquete POS o factura).`,
      "Abre la caja y haz tu primera venta real. Si quieres, te acompañamos por WhatsApp."],
    boton: { texto: "Abrir la caja", href: url("/caja", "habilitado") } }) }),

  renovacion_cancelada: (d: Datos): Correo => ({ asunto: "Cancelaste la renovación automática de Regenta", ...marco({
    previa: d.vence ? `Tu plan sigue activo hasta el ${d.vence}.` : "Tu plan sigue activo hasta el final del periodo pagado.", titulo: "Renovación cancelada",
    parrafos: [`${hola(d.nombre)}, la renovación automática con tarjeta de <b>${esc(txt(d.empresa, "tu droguería"))}</b> quedó cancelada. No se te cobrará de nuevo.`,
      `Tu plan sigue activo ${d.vence ? `hasta el <b>${esc(d.vence)}</b>` : "hasta el final del periodo pagado"}. Antes de esa fecha puedes renovar con el medio que prefieras.`],
    boton: { texto: "Renovar mi plan", href: url(`/contratar?plan=${encodeURIComponent(String(d.plan_id ?? "esencial"))}`, "renovacion_cancelada") } }) }),

  plan_cambiado: (d: Datos): Correo => ({ asunto: `Tu droguería pasó al plan ${d.plan ?? ""} de Regenta`, ...marco({
    previa: "Terminó el periodo del plan anterior.", titulo: `Ahora estás en ${esc(txt(d.plan, "tu nuevo plan"))}`,
    parrafos: [`${hola(d.nombre)}, terminó el periodo pagado del plan anterior de <b>${esc(txt(d.empresa, "tu droguería"))}</b> y desde hoy estás en <b>${esc(txt(d.plan, ""))}</b>.`,
      ...(Number(d.cajas) || Number(d.usuarios) ? [`Para quedar dentro del plan desactivamos ${Number(d.cajas) ? `<b>${esc(String(d.cajas))}</b> caja(s)` : ""}${Number(d.cajas) && Number(d.usuarios) ? " y " : ""}${Number(d.usuarios) ? `<b>${esc(String(d.usuarios))}</b> usuario(s)` : ""}. No se borró nada: vuelven con un clic si pasas a Pro.`] : [])],
    boton: { texto: "Ver mi droguería", href: url("/equipo", "plan_cambiado") } }) }),

  cupo_documentos: (d: Datos): Correo => ({ asunto: "Vas en el 90 % de tus documentos del mes", ...marco({
    previa: "Pasa a Pro y no pagues documentos extra.", titulo: "Tu droguería está vendiendo más",
    parrafos: [`${hola(d.nombre)}, <b>${esc(txt(d.empresa, "tu droguería"))}</b> lleva <b>${esc(String(d.documentos ?? ""))}</b> documentos electrónicos este mes, de <b>${esc(String(d.cupo ?? ""))}</b> que incluye tu plan ${esc(txt(d.plan, ""))}.`,
      `Los que pasen del cupo se cobran a ${pesos(Number(d.valor ?? 20))} cada uno. Si vendes así cada mes, el plan Pro (5.000 documentos, 3 cajas y usuarios ilimitados) te sale mejor.`],
    boton: { texto: "Pasar a Pro", href: url("/contratar?plan=pro", "cupo90") } }) }),

  cargo_documentos: (d: Datos): Correo => ({ asunto: `Documentos adicionales de ${d.mes ?? "el mes"}: ${pesos(Number(d.monto ?? 0))}`, ...marco({
    previa: "Tu droguería superó el cupo de documentos del plan.", titulo: "Documentos adicionales del mes",
    parrafos: [`${hola(d.nombre)}, en ${esc(txt(d.mes, "el mes pasado"))} <b>${esc(txt(d.empresa, "tu droguería"))}</b> emitió <b>${esc(String(d.documentos ?? ""))}</b> documentos electrónicos; tu plan incluye <b>${esc(String(d.cupo ?? ""))}</b>.`,
      `Los <b>${esc(String(d.extra ?? ""))}</b> adicionales suman <b>${pesos(Number(d.monto ?? 0))}</b>. Págalos por QR o transferencia a la llave Bre-B <b>${esc(txt(d.llave, ""))}</b>${d.titular ? ` (a nombre de ${esc(d.titular)})` : ""} con la referencia <b>${esc(txt(d.referencia, ""))}</b> y envíanos el comprobante.`,
      "Si vendes así cada mes, el plan Pro incluye 5.000 documentos y te sale mejor."],
    boton: { texto: "Enviar el comprobante por WhatsApp", href: wa(`Hola, adjunto el pago de documentos adicionales ${txt(d.referencia, "")} de ${txt(d.empresa, "mi droguería")}.`) } }) }),

  cuenta_por_suspender: (d: Datos): Correo => ({ asunto: "Tu plan de Regenta venció: renuévalo para no perder la caja", ...marco({
    previa: "En pocos días la cuenta se suspende.", titulo: "Renueva tu plan",
    parrafos: [`${hola(d.nombre)}, el plan de <b>${esc(txt(d.empresa, "tu droguería"))}</b> venció${d.vence ? ` el ${esc(String(d.vence))}` : ""}. Si no se renueva, la cuenta se suspende el <b>${esc(txt(d.suspende, "en pocos días"))}</b> (tus datos quedan guardados).`],
    boton: { texto: "Renovar mi plan", href: url("/contratar", "por_suspender") } }) }),

  resolucion_por_vencer: (d: Datos): Correo => ({ asunto: `Tu numeración DIAN ${d.prefijo ?? ""} está por ${d.motivo === "agotarse" ? "agotarse" : "vencer"}`, ...marco({
    previa: "Pide la nueva resolución antes de que la caja se detenga.", titulo: "Pide tu nueva resolución de numeración",
    parrafos: [`${hola(d.nombre)}, la numeración <b>${esc(txt(d.prefijo, ""))}</b> de <b>${esc(txt(d.empresa, "tu droguería"))}</b> ${d.motivo === "agotarse" ? `está por agotarse: quedan <b>${esc(String(d.quedan ?? ""))}</b> números` : `vence el <b>${esc(String(d.vence ?? ""))}</b>`}.`,
      "Solicita la nueva resolución en el portal MUISCA de la DIAN y envíanosla por WhatsApp: la cargamos el mismo día para que la caja no se detenga."],
    boton: { texto: "Enviar la resolución por WhatsApp", href: wa(`Hola, adjunto la nueva resolución DIAN de ${txt(d.empresa, "mi droguería")}.`) } }) }),

  anexo13_pendiente: (d: Datos): Correo => ({ asunto: `${d.urgente ? "Últimos días: " : ""}informe de control especial de ${d.mes ?? "el mes pasado"} (vence el ${d.vence ?? "día 10"})`, ...marco({
    previa: "Regenta ya tiene el informe listo para revisar y descargar.", titulo: "Tu informe mensual de control especial",
    parrafos: [`${hola(d.nombre)}, el informe de <b>${esc(txt(d.mes, "el mes pasado"))}</b> de <b>${esc(txt(d.empresa, "tu droguería"))}</b> al Fondo Rotatorio de Estupefacientes se presenta a más tardar el <b>${esc(txt(d.vence, "día 10"))}</b>, también en ceros si no hubo movimiento (Res. 1478 de 2006, art. 94).`,
      "Regenta lo arma con los movimientos de tu inventario: revísalo, descárgalo en Excel o en PDF, envíalo y márcalo como presentado para que este recordatorio no vuelva a salir."],
    boton: { texto: "Abrir el informe", href: url(String(d.ruta ?? "/control-especial/anexo-13"), "anexo13") } }) }),
  soporte_pendiente: (d: Datos): Correo => ({ asunto: `${d.vencidas ? "Plazo vencido: " : ""}${d.n} compra${Number(d.n) === 1 ? "" : "s"} sin documento soporte`, ...marco({
    previa: "Se genera desde la ficha de cada compra.", titulo: "Compras sin documento soporte",
    parrafos: [`${hola(d.nombre)}, en <b>${esc(txt(d.empresa, "tu droguería"))}</b> hay compras a proveedores no obligados a facturar sin documento soporte: ${esc(txt(d.lista, ""))}.`,
      "El documento soporte por operación se genera en el momento de la compra; el semanal, a más tardar el último día hábil de la semana (Res. DIAN 167 de 2021). Sin él, el costo y el IVA de esas compras quedan sin soporte."],
    boton: { texto: "Ver las compras", href: url("/compras", "soporte") } }) }),
  documento_rechazado: (d: Datos): Correo => d.demorado ? ({ asunto: `El documento ${d.documento ?? ""} lleva más de ${Number(d.horas) >= 48 ? 48 : 24} horas sin respuesta de la DIAN`, ...marco({
    previa: "Regenta lo sigue enviando solo.", titulo: "Un documento está demorado",
    parrafos: [`${hola(d.nombre)}, el documento <b>${esc(txt(d.documento, ""))}</b> de <b>${esc(txt(d.empresa, "tu droguería"))}</b>: ${esc(txt(d.error, "sin respuesta"))}`],
    boton: { texto: "Ver el documento", href: url(String(d.ruta ?? "/documentos?estado=pendiente"), "demorado") } }) }) : ({ asunto: `La DIAN rechazó el documento ${d.documento ?? ""}`, ...marco({
    previa: "Revísalo y reenvíalo desde Regenta.", titulo: "Un documento necesita tu revisión",
    parrafos: [`${hola(d.nombre)}, el documento <b>${esc(txt(d.documento, ""))}</b> de <b>${esc(txt(d.empresa, "tu droguería"))}</b> no fue aceptado: ${esc(txt(d.error, "sin detalle"))}.`,
      "Corrige el dato que indica (por ejemplo, el correo o el documento del cliente) y pulsa «Reenviar a la DIAN» en el detalle de la venta."],
    boton: { texto: "Ver la venta", href: url(String(d.ruta ?? "/ventas?dian=rechazado"), "rechazado") } }) }),

  // ── Embudo comercial (solicitudes de demo con autorización)
  embudo_1: (d: Datos): Correo => ({ asunto: "¿Cuánta plata se te vence al año?", ...marco({
    previa: "Haz la cuenta en 30 segundos.", titulo: primer(d.nombre) ? `${primer(d.nombre)}, la plata se va en lo que se vence` : "La plata se va en lo que se vence",
    parrafos: ["En una droguería, cada caja vencida es plata que ya pagaste y no vuelve. Con un 2 % de vencidos sobre un inventario de $40 millones, son $800.000 al año.",
      "Regenta te muestra, lote por lote, qué no alcanzarás a vender antes de su fecha, y la caja vende primero lo que vence antes."],
    boton: { texto: "Hacer la cuenta con mis cifras", href: url("/#demo", "embudo_1") }, baja: String(d.baja) }) }),

  embudo_2: (d: Datos): Correo => ({ asunto: "La alerta del INVIMA que nadie alcanzó a leer", ...marco({
    previa: "Regenta la cruza con tus lotes.", titulo: "Alertas del INVIMA, cruzadas con tu inventario",
    parrafos: ["Cuando el INVIMA publica una alerta de un lote falsificado o defectuoso, alguien tiene que leerla y buscar en la estantería. Casi nunca pasa a tiempo.",
      "Regenta lee las alertas oficiales y te avisa solo si tienes ese lote, ese registro sanitario o ese producto. Y guarda la constancia para la visita de la secretaría de salud.",
      "De 15 programas para droguerías que revisamos, ninguno ofrece este cruce."],
    boton: { texto: "Ver cómo funciona", href: url("/funciones/alertas-invima", "embudo_2") }, baja: String(d.baja) }) }),

  embudo_3: (d: Datos): Correo => ({ asunto: "POS genérico vs. software para droguería", ...marco({
    previa: "12 criterios para elegir bien.", titulo: "Un POS genérico cobra. Regenta piensa como un regente.",
    parrafos: ["El programa de la tienda de la esquina no sabe de lotes, vencimientos ni alertas sanitarias. Te dejamos los 12 criterios que usamos como distribuidor para elegir software de droguería."],
    boton: { texto: "Leer los 12 criterios", href: url("/guias/como-elegir-software-drogueria", "embudo_3") }, baja: String(d.baja) }) }),

  embudo_4: (d: Datos): Correo => ({ asunto: "Precios claros (y pruébalo gratis antes)", ...marco({
    previa: "Certificado digital incluido. Sin permanencia.", titulo: "Lo que cuesta Regenta",
    parrafos: ["Esencial $89.900 y Pro $139.900 al mes, con certificado digital y habilitación DIAN incluidos, sin instalación y sin permanencia. Pagando el año, 2 meses gratis.",
      "Antes de pagar puedes usarlo 14 días gratis con tu propia droguería, sin tarjeta: cargas tus productos, vendes y ves tus cifras."],
    boton: { texto: "Probar 14 días gratis", href: url("/prueba", "embudo_4") }, baja: String(d.baja) }) }),

  embudo_5: (d: Datos): Correo => ({ asunto: "¿Lo vemos juntos en 15 minutos?", ...marco({
    previa: "Te mostramos Regenta con tus productos.", titulo: primer(d.nombre) ? `${primer(d.nombre)}, ¿lo vemos juntos?` : "¿Lo vemos juntos?",
    parrafos: ["En 15 minutos por videollamada te mostramos Regenta con productos como los tuyos: la caja, el pedido sugerido, los vencimientos y las alertas del INVIMA.", "Respóndenos este correo o escríbenos por WhatsApp y agendamos."],
    boton: { texto: "Agendar por WhatsApp", href: wa(`Hola, quiero agendar la demostración de Regenta${d.drogueria ? ` para ${d.drogueria}` : ""}.`) }, baja: String(d.baja) }) }),
} as const;

export type Plantilla = keyof typeof PLANTILLAS;
export const COMERCIALES: Plantilla[] = ["embudo_1", "embudo_2", "embudo_3", "embudo_4", "embudo_5"];
/** Días después de la solicitud de demo en que sale cada correo del embudo. */
export const EMBUDO: [Plantilla, number][] = [["embudo_1", 1], ["embudo_2", 3], ["embudo_3", 6], ["embudo_4", 10], ["embudo_5", 15]];
