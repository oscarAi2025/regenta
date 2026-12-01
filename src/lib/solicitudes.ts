import "server-only";
import { after } from "next/server";
import { z } from "zod";
import { sinRLS } from "./db";
import { ipCliente } from "./api";
import { avisar, encolarEmbudo, enviarAhora } from "./correo";
import { TEXTO_CORREOS } from "./sitio";
import { registrarEvento } from "./visitas-demo";

/** Datos de un prospecto: formulario de la web, oferta dentro de la demo o pantalla de entrada a la demo. */
export const Solicitud = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(120),
  drogueria: z.string().trim().min(2, "Escribe el nombre de la droguería").max(160),
  ciudad: z.string().trim().max(80).nullish(),
  telefono: z.string().trim().regex(/^[\d\s+()-]{7,20}$/, "Escribe un celular válido"),
  email: z.string().trim().email("Correo no válido").max(160).nullish().or(z.literal("")),
  cajas: z.string().trim().max(20).nullish(),
  mensaje: z.string().trim().max(1000).nullish(),
  origen: z.string().trim().max(200).nullish(),
  acepta: z.union([z.boolean(), z.literal("on"), z.literal("")]).nullish(),
  web: z.string().optional(),
});
export type DatosSolicitud = z.infer<typeof Solicitud>;

/**
 * Guarda la solicitud, avisa a la gerencia al momento (correo con todos los datos), encola el embudo si dejó correo y,
 * si viene de una visita a la demo, la une a ella (consola → Visitas a la demo). Devuelve el id.
 * Con `enSegundoPlano`, el envío del aviso no retrasa la respuesta.
 */
export async function guardarSolicitud(req: Request, d: DatosSolicitud, visita: string | null, nota?: string, enSegundoPlano = false) {
  const acepta = !!d.email && (d.acepta === true || d.acepta === "on");
  const consentimiento = acepta ? { texto: TEXTO_CORREOS, fecha: new Date().toISOString(), ip: ipCliente(req), navegador: (req.headers.get("user-agent") ?? "").slice(0, 200), origen: d.origen ?? null } : null;
  const id = await sinRLS(async (c) => {
    const id = Number((await c.query(
      `insert into solicitudes_demo (nombre, drogueria, ciudad, telefono, email, cajas, mensaje, origen, acepta_correos, consentimiento) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
      [d.nombre, d.drogueria, d.ciudad || null, d.telefono, d.email || null, d.cajas || null, d.mensaje || null, d.origen || null, acepta, consentimiento ? JSON.stringify(consentimiento) : null])).rows[0].id);
    // Aviso a la gerencia con todos los datos (también si no dejó correo); el del embudo ya no se duplica (misma clave).
    await avisar(c, `aviso:solicitud:${id}`, "solicitud_recibida", { nombre: d.nombre, drogueria: d.drogueria, ciudad: d.ciudad, telefono: d.telefono, email: d.email || null, cajas: d.cajas, mensaje: nota ?? d.mensaje, origen: d.origen, acepta_correos: acepta ? "sí" : "no" });
    if (d.email) await encolarEmbudo(c, { id, email: d.email, nombre: d.nombre, drogueria: d.drogueria, acepta });
    if (visita) await c.query(`update demo_visitas set solicitud_id = $1 where id = $2`, [id, visita]);
    return id;
  });
  // En la entrada a la demo el correo sale después de responder (la persona no espera al envío); si el entorno no lo
  // permite, la tarea programada envía lo pendiente igualmente.
  const enviar = async () => {
    await enviarAhora(`solicitud:${id}`);
    if (visita) await registrarEvento(visita, "datos", `${d.nombre} · ${d.drogueria}${d.ciudad ? ` · ${d.ciudad}` : ""} · ${d.telefono}`);
  };
  if (enSegundoPlano) { try { after(enviar); } catch { await enviar(); } } else await enviar();
  return id;
}
