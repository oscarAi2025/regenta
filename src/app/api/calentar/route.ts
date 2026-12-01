import { pool } from "@/lib/db";

// Mantiene caliente el servidor (01/12/2026, «va muy lento»): la función programada «calentar» lo llama cada 4 minutos
// para que siempre haya una instancia viva con su conexión a la base abierta (el arranque en frío costaba 0,5–1 s).
// Devuelve solo tiempos (sin datos): sirve también para medir en producción la ida a la base.
export const dynamic = "force-dynamic";

export async function GET() {
  const t0 = performance.now();
  const nueva = pool.idleCount === 0;
  const c = await pool.connect();
  const conexion = Math.round(performance.now() - t0);
  const idas: number[] = [];
  try {
    for (let i = 0; i < 3; i++) { const t = performance.now(); await c.query("select 1"); idas.push(Math.round((performance.now() - t) * 10) / 10); }
  } finally { c.release(); }
  return Response.json({ ok: true, conexion_ms: conexion, conexion_nueva: nueva, ida_bd_ms: idas, total_ms: Math.round(performance.now() - t0) },
    { headers: { "cache-control": "no-store" } });
}
