import { NextResponse } from "next/server";
import { ipCliente, limitador, limiteBD, mismoOrigen } from "@/lib/api";
import { guardarSolicitud, Solicitud } from "@/lib/solicitudes";
import { visitaActual } from "@/lib/visitas-demo";

/** Solicitud de demostración desde la página comercial. */
// Límite por IP: 5 solicitudes válidas cada 10 minutos (por instancia del servidor).
const permitido = limitador(5, 600000);

export async function POST(req: Request) {
  if (!mismoOrigen(req)) return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
  const cuerpo = await req.json().catch(() => null);
  // Trampa para bots: si el campo oculto viene lleno, se responde como si todo saliera bien y no se guarda nada.
  if (cuerpo && typeof cuerpo.web === "string" && cuerpo.web.length > 0) return NextResponse.json({ ok: true }, { status: 201 });
  const p = Solicitud.safeParse(cuerpo);
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Revisa los datos" }, { status: 400 });
  // Solo cuentan las solicitudes válidas: corregir un dato mal escrito no gasta el límite.
  if (!permitido(ipCliente(req))) return NextResponse.json({ error: "Ya recibimos tus datos. Si quieres, escríbenos por WhatsApp." }, { status: 429 });
  const d = p.data;
  if (!(await limiteBD(`demo:ip:${ipCliente(req)}`, 20, "1 day")) || (d.email && !(await limiteBD(`demo:correo:${d.email.toLowerCase()}`, 3, "1 day"))))
    return NextResponse.json({ error: "Ya recibimos tus datos. Si quieres, escríbenos por WhatsApp." }, { status: 429 });
  // Si dejó sus datos desde dentro de la demo, la solicitud queda unida a su visita (consola → Visitas a la demo).
  await guardarSolicitud(req, d, await visitaActual());
  return NextResponse.json({ ok: true }, { status: 201 });
}
