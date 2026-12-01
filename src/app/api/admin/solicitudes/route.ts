import { z } from "zod";
import { NextResponse } from "next/server";
import { sinRLS } from "@/lib/db";
import { conAdmin, evento } from "@/lib/admin";

const Cambio = z.object({ id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER), estado: z.enum(["nueva", "contactada", "cliente", "descartada"]), nota: z.string().trim().max(1000).nullish() });

/** Cambiar el estado de una solicitud de demo. */
export const PATCH = conAdmin(async (a, req) => {
  const p = Cambio.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  const n = await sinRLS((c) => c.query(`update solicitudes_demo set estado = $2, nota = coalesce($3, nota) where id = $1`, [p.data.id, p.data.estado, p.data.nota ?? null]));
  if (!n.rowCount) return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
  await evento(a, "solicitud_" + p.data.estado, null, { id: p.data.id });
  return NextResponse.json({ ok: true });
});

/** Todos los prospectos en un archivo que abre Excel (01/12/2026, Oscar: «yo tengo que tenerlos para dar seguimiento»):
 *  nombre, droguería, WhatsApp, correo, ciudad, de dónde llegó, estado, nota y fecha. */
export const GET = conAdmin(async (a) => {
  const filas = await sinRLS(async (c) => (await c.query(
    `select to_char(creado at time zone 'America/Bogota', 'YYYY-MM-DD HH24:MI') fecha, nombre, drogueria, telefono, email, ciudad, origen, estado, nota
     from solicitudes_demo order by creado desc`)).rows);
  await evento(a, "solicitudes_exportadas", null, { n: filas.length });
  const celda = (v: unknown) => { const t = String(v ?? "").replace(/"/g, '""'); return /^[=+\-@]/.test(t) ? `"'${t}"` : `"${t}"`; };
  const cab = ["Fecha", "Nombre", "Droguería", "WhatsApp", "Correo", "Ciudad", "De dónde llegó", "Estado", "Nota"];
  const csv = "﻿" + [cab.join(";"), ...filas.map((f) => [f.fecha, f.nombre, f.drogueria, f.telefono, f.email, f.ciudad, f.origen, f.estado, f.nota].map(celda).join(";"))].join("\r\n");
  return new NextResponse(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="prospectos-regenta-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
});
