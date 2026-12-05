import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { sinRLS } from "./db";
import { esUuid, ipCliente } from "./api";
import { dispositivo, geoDesde, leerOrigen } from "./visitas-demo-core";
import { COOKIE_INTERNO } from "./interno";
import { avisar, enviarAhora } from "./correo";

/**
 * Visitas a la droguería de demostración (consola /admin/demo, 08/11/2026): de dónde vienen, desde qué ciudad y
 * dispositivo, y qué hacen dentro. Nunca rompe la demo: cualquier fallo (p. ej. sin el SQL 039) se ignora.
 * Ubicación: la que da Netlify a partir de la IP (cabecera x-nf-geo), a nivel de ciudad; la IP no se guarda, solo un
 * resumen irreversible (HMAC) para saber si la misma persona vuelve.
 */
export const COOKIE_VISITA = "regenta_demo_visita";
export const COOKIE_ORIGEN = "regenta_origen";
export const TIPOS_EVENTO = ["pagina", "venta", "ia", "oferta", "contratar", "whatsapp", "datos"] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];

const corto = (s: unknown, n: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n) : "") || null;
const enNetlify = () => !!(process.env.NETLIFY || process.env.SITE_ID);

/** Ciudad, departamento y país según Netlify (solo se cree la cabecera en Netlify, que la sobrescribe siempre). */
export const geo = (req: Request) => geoDesde(enNetlify() ? req.headers.get("x-nf-geo") : null);

/** Resumen irreversible de la IP para reconocer visitas repetidas sin guardarla. */
export function visitante(req: Request) {
  const ip = ipCliente(req);
  if (ip === "local") return null;
  return createHash("sha256").update(`${process.env.REGENTA_SESSION_SECRET ?? ""}:visitante:${ip}`).digest("hex").slice(0, 16);
}

/** Crea la visita al entrar a la demo y deja su id en una cookie de la sesión de demo. */
export async function crearVisita(req: Request, rol: string) {
  try {
    const jar = await cookies();
    const o = leerOrigen(jar.get(COOKIE_ORIGEN)?.value);
    // Sin cookie de origen (entrada directa a /demo): el referente de esta petición, si viene de otro sitio.
    if (!o.origen) { try { const r = new URL(req.headers.get("referer") ?? ""); if (r.host && r.host !== req.headers.get("host")) o.origen = corto(r.host.replace(/^www\./, ""), 60); } catch {} }
    if (jar.get(COOKIE_INTERNO)?.value === "1") o.origen = "interno"; // visita del equipo: se guarda, pero no cuenta
    const g = geo(req), d = dispositivo(req.headers.get("user-agent") ?? "");
    const id = await sinRLS(async (c) => (await c.query(
      `insert into demo_visitas (rol, ciudad, region, pais, dispositivo, navegador, sistema, origen, campana, landing, referente, visitante)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
      [rol, g.ciudad, g.region, g.pais, d.dispositivo, d.navegador, d.sistema, o.origen ?? "directo", o.campana, o.landing, o.referente, visitante(req)])).rows[0].id as string);
    jar.set(COOKIE_VISITA, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 12 * 3600 });
    return id;
  } catch (e) { console.error("visita demo", (e as Error).message); return null; }
}

/** Id de la visita actual (cookie), o null. */
export async function visitaActual() {
  const v = (await cookies()).get(COOKIE_VISITA)?.value ?? "";
  return esUuid(v) ? v : null;
}

/** Guarda un paso de la visita. Silencioso ante cualquier fallo. */
export async function registrarEvento(visita: string | null, tipo: TipoEvento, detalle?: string | null) {
  if (!visita) return;
  try {
    await sinRLS(async (c) => {
      const r = await c.query(`update demo_visitas set ultima = now() where id = $1 and creada > now() - interval '1 day'`, [visita]);
      if (r.rowCount) await c.query(`insert into demo_eventos (visita_id, tipo, detalle) values ($1, $2, $3)`, [visita, tipo, corto(detalle, 240)]);
    });
  } catch (e) { console.error("evento demo", (e as Error).message); }
}

/** Aviso a la gerencia cuando un prospecto conocido vuelve a la demo (2.ª visita o más), para llamarle en caliente
 *  (Oscar, 05/12/2026). Se reconoce por el resumen de la IP; solo avisa si alguna visita anterior dejó sus datos (sin
 *  celular no hay a quién llamar: esas vueltas se ven en la consola). Una vez por persona y día; nunca bloquea la demo. */
export async function avisarVuelta(visita: string | null) {
  if (!visita) return;
  try {
    const clave = await sinRLS(async (c) => {
      const v = (await c.query(`select visitante, ciudad, dispositivo, origen from demo_visitas where id = $1`, [visita])).rows[0];
      if (!v?.visitante || v.origen === "interno") return null;
      const previas = (await c.query(`select creada, ciudad, solicitud_id, (select count(*)::int from demo_eventos e where e.visita_id = d.id) pasos
        from demo_visitas d where visitante = $1 and id <> $2 and coalesce(origen, '') <> 'interno' and creada > now() - interval '90 days' order by creada desc limit 20`, [v.visitante, visita])).rows;
      const sol = previas.find((p) => p.solicitud_id)?.solicitud_id;
      if (!previas.length || !sol) return null;
      const s = (await c.query(`select nombre, drogueria, ciudad, telefono, email, origen from solicitudes_demo where id = $1`, [sol])).rows[0];
      if (!s) return null;
      await c.query(`update demo_visitas set solicitud_id = $1 where id = $2 and solicitud_id is null`, [sol, visita]);
      const dia = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
      const k = `aviso:demo-vuelve:${v.visitante}:${dia}`;
      const fecha = (d: Date) => new Date(d).toLocaleString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
      await avisar(c, k, "demo_vuelve", {
        nombre: s.nombre, drogueria: s.drogueria, telefono: s.telefono, email: s.email, ciudad: s.ciudad ?? v.ciudad,
        visitas: previas.length + 1, ahora: `Dentro de la demo ahora mismo (${[v.ciudad, v.dispositivo].filter(Boolean).join(", ") || "sin ubicación"})`,
        historial: previas.slice(0, 5).map((p) => `${fecha(p.creada)}${p.ciudad ? ` · ${p.ciudad}` : ""} · ${p.pasos} pasos`).join(" | "),
        origen: s.origen,
      });
      return k;
    });
    if (clave) await enviarAhora(clave.replace(/^aviso:/, "")).catch(() => {});
  } catch (e) { console.error("vuelta demo", (e as Error).message); }
}
