import { NextResponse, after } from "next/server";
import { sinRLS } from "@/lib/db";
import { ipCliente, limiteBD, mismoOrigen } from "@/lib/api";
import { crearSesion, demoActiva, leerSesion, USUARIOS_DEMO, type Rol } from "@/lib/sesion";
import { avisarVuelta, crearVisita } from "@/lib/visitas-demo";
import { guardarSolicitud, Solicitud } from "@/lib/solicitudes";

// «Probar la demo»: un clic (formulario POST desde el propio sitio) entra a la droguería de demostración, sin registro.
// Es POST con verificación de origen para que otro sitio no pueda cambiarle la sesión a nadie, y nunca reemplaza
// la sesión de una droguería real.
const DEMO: Record<string, string> = USUARIOS_DEMO;

// Redirección relativa: en Netlify req.url trae el host interno del despliegue (main--sitio.netlify.app), y una
// redirección absoluta con él mandaba al visitante a otro dominio, sin la cookie de sesión recién creada.
const ir = (ruta: string) => new NextResponse(null, { status: 303, headers: { Location: ruta } });

export async function POST(req: Request) {
  if (!demoActiva() || !mismoOrigen(req)) return ir("/#demo");
  // Tope de entradas por conexión: la demo es pública y cada entrada crea una sesión y una visita.
  if (!(await limiteBD(`demo:entrar:${ipCliente(req)}`, 40, "1 hour"))) return ir("/#demo");
  const form = await req.formData().catch(() => null);
  const actual = await leerSesion();
  if (actual) {
    const esDemo = await sinRLS(async (c) => (await c.query(`select demo from empresas where id = $1`, [actual.empresa])).rows[0]?.demo);
    if (!esDemo) return ir("/inicio");
  }
  const uid = DEMO[String(form?.get("rol") ?? "dueno")] ?? DEMO.dueno;
  const m = await sinRLS(async (c) => (await c.query(`select m.empresa_id, m.nombre, m.rol from miembros m join empresas e on e.id = m.empresa_id where m.user_id = $1 and m.activo and e.demo limit 1`, [uid])).rows[0]);
  if (!m) return ir("/entrar");
  await crearSesion({ uid, empresa: m.empresa_id, nombre: m.nombre, rol: m.rol as Rol });
  // Consola → Visitas a la demo: de dónde viene, ciudad, dispositivo y qué hace dentro (nunca bloquea la entrada).
  const visita = await crearVisita(req, String(form?.get("rol") ?? "dueno"));
  // Pantalla de entrada (01/12/2026, Oscar: «recoge datos»): si dejó droguería y WhatsApp, queda como prospecto unido a
  // su visita y la gerencia recibe el aviso al momento, mientras la persona está dentro. Nunca bloquea la entrada.
  const nuevo = await prospecto(req, form, visita);
  // Vuelve un prospecto conocido: aviso a la gerencia para llamarle mientras está dentro (si deja datos ahora, ya avisa
  // la solicitud nueva). Después de responder: la entrada no espera al correo.
  if (!nuevo) { try { after(() => avisarVuelta(visita)); } catch { await avisarVuelta(visita); } }
  return ir(m.rol === "cajero" ? "/caja" : "/inicio");
}

async function prospecto(req: Request, form: FormData | null, visita: string | null): Promise<boolean> {
  if (!form?.get("telefono") || String(form.get("web") ?? "")) return false; // sin datos o trampa para bots
  const p = Solicitud.safeParse({
    nombre: String(form.get("nombre") ?? ""), drogueria: String(form.get("drogueria") ?? ""), telefono: String(form.get("telefono") ?? ""),
    ciudad: String(form.get("ciudad") ?? "") || null, email: String(form.get("email") ?? "") || null, origen: "demo-entrada",
  });
  if (!p.success || !(await limiteBD(`demo:datos:${ipCliente(req)}`, 5, "1 day"))) return false;
  try { await guardarSolicitud(req, p.data, visita, "Está dentro de la demo AHORA MISMO: llámalo o escríbele por WhatsApp ya.", true); return true; }
  catch (e) { console.error("prospecto demo", (e as Error).message); return false; }
}

/** Enlaces antiguos a /demo: página mínima con el botón (un GET nunca crea sesión). */
export async function GET() {
  const html = `<!doctype html><html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Probar Regenta</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#102a43;color:#fff;font-family:system-ui,sans-serif}form{text-align:center;padding:24px}h1{font-size:28px}button{font:600 18px system-ui;background:#0b7a55;color:#fff;border:0;border-radius:12px;padding:16px 28px;cursor:pointer}</style></head>
<body><form method="post" action="/demo"><h1>Entra a la droguería de demostración</h1><p>Sin registro y sin tarjeta.</p><button autofocus>Probar la demo ahora</button></form></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
