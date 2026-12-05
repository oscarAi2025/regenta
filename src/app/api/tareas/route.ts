import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { procesarCola } from "@/lib/dian";
import { enviarPendientes, programarRecordatorios } from "@/lib/correo";
import { sincronizarInvima } from "@/lib/invima";
import { sinRLS } from "@/lib/db";
import { cancelarReemplazadas } from "@/lib/pagos-eventos";
import { sincronizarStripe } from "@/lib/pagos-stripe";
import { recuperarPagos } from "@/lib/recuperar-pagos";
import { avisarAnexo13 } from "@/lib/anexo13-avisos";
import { aplicarBajadas, avisarCupoDocumentos, avisarNumeraciones, avisarRechazos, avisarDemorados, avisarSoporte, cobrarDocumentosExtra, revisarPruebas, revisarSuscripciones } from "@/lib/operacion";

export const dynamic = "force-dynamic";
export const maxDuration = 26;

function autorizado(req: Request) {
  const k = process.env.REGENTA_CRON_KEY;
  const h = req.headers.get("authorization") ?? "";
  if (!k || k.length < 24) return false;
  const a = Buffer.from(h), b = Buffer.from(`Bearer ${k}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Tarea programada (cada 15 minutos desde Netlify): recordatorios de pago, correos pendientes, cola DIAN y, cada 6 horas,
 *  alertas del INVIMA. Cada parte es independiente: si una falla, las demás siguen. Protegida con REGENTA_CRON_KEY. */
export async function POST(req: Request) {
  if (!autorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const r: Record<string, unknown> = {};
  const paso = async (k: string, f: () => Promise<unknown>) => { try { r[k] = await f(); } catch (e) { r[k] = { error: (e as Error).message }; } };
  await paso("recordatorios", programarRecordatorios);
  await paso("recuperar_pagos", recuperarPagos); // QR sin confirmar y pagos abandonados: correo al cliente y copia a la gerencia
  await paso("correos", () => enviarPendientes(80));
  await paso("dian", () => procesarCola(50));
  const minuto = new Date().getUTCMinutes();
  if (minuto < 15 || new URL(req.url).searchParams.get("operacion") === "1") { // una vez por hora (la tarea corre cada 15 minutos)
    await paso("suscripciones", revisarSuscripciones);
    await paso("pruebas", revisarPruebas); // prueba gratis: aviso antes del fin y modo consulta al terminar sin pagar
    await paso("stripe", sincronizarStripe); // renovaciones, cobros fallidos y cancelaciones (con o sin webhook)
    await paso("stripe_reemplazadas", cancelarReemplazadas);
    await paso("bajadas", aplicarBajadas);
    await paso("documentos_extra", cobrarDocumentosExtra);
    await paso("cupo_documentos", avisarCupoDocumentos);
    await paso("numeraciones", avisarNumeraciones);
    await paso("rechazos", avisarRechazos);
    await paso("demorados", avisarDemorados);
    await paso("soporte", avisarSoporte);   // compras sin documento soporte (Res. 167/2021)
    await paso("anexo13", () => avisarAnexo13()); // recordatorio del informe de control especial (días 1 a 10)
    await paso("correos_avisos", () => enviarPendientes(80));
  }
  await paso("limpieza", () => sinRLS(async (c) => ({
    intentos: (await c.query(`delete from intentos_acceso where creado < now() - interval '1 day'`)).rowCount,
    invitaciones: (await c.query(`delete from invitaciones where expira < now() - interval '30 days'`)).rowCount,
    sesiones: (await c.query(`delete from sesiones_cerradas where vence < now()`)).rowCount,
    idem: (await c.query(`delete from operaciones_idem where creado < now() - interval '7 days'`)).rowCount,
  })));
  await paso("visitas_demo", () => sinRLS(async (c) => (await c.query(`select purgar_visitas_demo() n`)).rows[0]?.n ?? 0)); // 12 meses
  await paso("web_eventos", () => sinRLS(async (c) => (await c.query(`select purgar_web_eventos() n`)).rows[0]?.n ?? 0)); // 12 meses
  if (new URL(req.url).searchParams.get("invima") === "1" || (new Date().getUTCHours() % 6 === 0 && minuto < 15)) await paso("invima", sincronizarInvima);
  return NextResponse.json(r);
}
