import { NextResponse } from "next/server";
import { sinRLS } from "@/lib/db";
import { ipCliente, limiteBD, mismoOrigen } from "@/lib/api";
import { crearSesion, leerSesion } from "@/lib/sesion";
import { visitaActual, registrarEvento } from "@/lib/visitas-demo";
import { crearPrueba, DatosPrueba } from "@/lib/prueba";
import { enviarAhora } from "@/lib/correo";
import { problemaClave } from "@/lib/claves";

const mal = (error: string, status = 400, extra: Record<string, unknown> = {}) => NextResponse.json({ error, ...extra }, { status });

/** Crea la prueba gratis con la droguería del visitante y lo deja dentro, con su sesión (reemplaza la de la demo). */
export async function POST(req: Request) {
  if (!mismoOrigen(req) || !(req.headers.get("content-type") ?? "").includes("application/json")) return mal("Solicitud no permitida", 403);
  const cuerpo = await req.json().catch(() => null);
  if (cuerpo?.web) return NextResponse.json({ ok: true, ir: "/" }); // trampa para bots: no crea nada
  const p = DatosPrueba.safeParse(cuerpo);
  if (!p.success) { const i = p.error.issues[0]; return mal(i?.message ?? "Revisa los datos", 400, { campo: i?.path[0] }); }
  const problema = problemaClave(p.data.clave);
  if (problema) return mal(problema, 400, { campo: "clave" });
  const ip = ipCliente(req);
  // Cada prueba crea una droguería: tope por conexión (una droguería real crea una; el resto cubre errores y otra sede).
  if (!(await limiteBD(`prueba:crear:${ip}`, 5, "1 day"))) return mal("Ya creaste varias pruebas hoy desde esta conexión. Escríbenos por WhatsApp y te ayudamos.", 429);
  const actual = await leerSesion();
  if (actual) {
    const demo = await sinRLS(async (c) => (await c.query(`select demo from empresas where id = $1`, [actual.empresa])).rows[0]?.demo);
    if (!demo) return mal("Ya tienes una sesión abierta en tu droguería: sal primero si quieres crear otra.", 409, { entrar: true });
  }
  const visita = await visitaActual();
  let r;
  try { r = await sinRLS((c) => crearPrueba(c, p.data, { visita, ip, navegador: req.headers.get("user-agent") ?? "" })); }
  catch (e) {
    // Dos envíos a la vez con el mismo NIT o correo: el índice único lo frena; se responde como el caso normal.
    if ((e as { code?: string }).code === "23505") return mal("Esa droguería o ese correo ya están en Regenta: entra con tu contraseña.", 409, { entrar: true });
    console.error("prueba", (e as Error).message);
    return mal("No pudimos crear tu prueba. Intenta de nuevo o escríbenos por WhatsApp.", 500);
  }
  if (!r.ok) return mal(r.error, r.entrar ? 409 : 400, { campo: r.campo, entrar: r.entrar });
  await crearSesion({ uid: r.cuenta, empresa: r.empresa, nombre: r.nombre, rol: "dueno" });
  await registrarEvento(visita, "datos", `Creó su prueba gratis: ${p.data.drogueria} · ${p.data.telefono}`);
  if (r.correo) await enviarAhora(r.correo).catch(() => {}); // si falla, la tarea programada lo envía
  return NextResponse.json({ ok: true, ir: "/inicio?bienvenida=prueba" });
}
