import "server-only";
import { z } from "zod";
import type { Tx } from "./db";
import { crearDrogueria } from "./alta";
import { cifrarClave, problemaClave } from "./claves";
import { encolar } from "./correo";
import { nitSinDv } from "./validar";
import { PRUEBA_DIAS } from "./prueba-comun";
import { TEXTO_CORREOS } from "./sitio";

/** Prueba gratis con la propia droguería (05/12/2026): sin tarjeta, plan Pro completo durante PRUEBA_DIAS días, con el
 *  catálogo maestro listo para buscar y numeraciones de pruebas (los documentos salen simulados, nunca van a la DIAN),
 *  así la persona sigue facturando con su programa actual mientras prueba. Al terminar sin pagar, la cuenta pasa a modo
 *  consulta (revisarPruebas); al pagar, sigue igual con todo lo cargado. */
export const DatosPrueba = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(120),
  drogueria: z.string().trim().min(2, "Escribe el nombre de la droguería").max(160),
  nit: z.string().trim().regex(/^[\d.\s-]{6,15}$/, "Escribe el NIT de la droguería (o tu cédula) sin letras"),
  ciudad: z.string().trim().max(80).nullish(),
  telefono: z.string().trim().regex(/^[\d\s+()-]{7,20}$/, "Escribe un celular válido"),
  email: z.string().trim().toLowerCase().email("Correo no válido").max(160),
  clave: z.string().max(200),
  acepta: z.literal(true, { errorMap: () => ({ message: "Acepta los términos para crear tu prueba" }) }),
  correos: z.boolean().optional(),
  origen: z.string().trim().max(200).nullish(),
  web: z.string().optional(),
});
export type DatosPrueba = z.infer<typeof DatosPrueba>;

export type ResultadoPrueba = { ok: true; empresa: string; cuenta: string; nombre: string; correo: string | null } | { ok: false; error: string; campo?: string; entrar?: boolean };

/** Crea droguería + dueño con su contraseña y deja el prospecto en la consola (con aviso a la gerencia al encolar la
 *  bienvenida). Todo en la transacción `c`. */
export async function crearPrueba(c: Tx, d: DatosPrueba, extra: { visita: string | null; ip: string; navegador: string }): Promise<ResultadoPrueba> {
  const problema = problemaClave(d.clave);
  if (problema) return { ok: false, error: problema, campo: "clave" };
  const nit = nitSinDv(d.nit);
  if (nit.length < 6 || nit.length > 10) return { ok: false, error: "El NIT va sin dígito de verificación: de 6 a 10 números", campo: "nit" };
  if ((await c.query(`select 1 from cuentas where lower(email) = $1`, [d.email])).rowCount)
    return { ok: false, error: "Ya tienes una cuenta con ese correo: entra con tu contraseña.", campo: "email", entrar: true };
  if ((await c.query(`select 1 from empresas where nit = $1`, [nit])).rowCount)
    return { ok: false, error: "Esa droguería ya está en Regenta: entra con tu correo o escríbenos por WhatsApp.", campo: "nit", entrar: true };

  const empresa = await crearDrogueria(c, { nit, empresa: d.drogueria, plan: "pro", telefono: d.telefono, email: d.email, pruebaDias: PRUEBA_DIAS });
  const cuenta = (await c.query(`insert into cuentas (email, nombre, clave_hash, ultimo_ingreso) values ($1, $2, $3, now()) returning id`,
    [d.email, d.nombre, await cifrarClave(d.clave)])).rows[0].id as string;
  await c.query(`insert into miembros (empresa_id, user_id, nombre, rol) values ($1, $2, $3, 'dueno')`, [empresa, cuenta, d.nombre]);

  // Prospecto en la consola (Solicitudes y Visitas a la demo). Sin embudo comercial: ya es cliente en prueba.
  const acepta = !!d.correos;
  const consentimiento = acepta ? { texto: TEXTO_CORREOS, fecha: new Date().toISOString(), ip: extra.ip, navegador: extra.navegador.slice(0, 200), origen: d.origen ?? null } : null;
  const solicitud = Number((await c.query(
    `insert into solicitudes_demo (nombre, drogueria, ciudad, telefono, email, mensaje, origen, acepta_correos, consentimiento) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
    [d.nombre, d.drogueria, d.ciudad || null, d.telefono, d.email, `Creó su prueba gratis de ${PRUEBA_DIAS} días (NIT ${nit}).`, `prueba-14-dias${d.origen ? `:${d.origen}` : ""}`.slice(0, 200), acepta,
      consentimiento ? JSON.stringify(consentimiento) : null])).rows[0].id);
  if (extra.visita) await c.query(`update demo_visitas set solicitud_id = $1 where id = $2 and solicitud_id is null`, [solicitud, extra.visita]);

  // Bienvenida al dueño; encolar avisa también a la gerencia con estos datos (llamarle hoy es lo que más convierte).
  const hasta = (await c.query(`select to_char(prueba_hasta, 'DD/MM/YYYY') h from empresas where id = $1`, [empresa])).rows[0].h as string;
  const clave = `prueba:${empresa}:bienvenida`;
  const nuevo = await encolar(c, { clave, para: d.email, plantilla: "prueba_bienvenida", empresa,
    datos: { nombre: d.nombre, empresa: d.drogueria, hasta, nit, telefono: d.telefono, ciudad: d.ciudad || null, origen: d.origen || null } });
  return { ok: true, empresa, cuenta, nombre: d.nombre, correo: nuevo ? clave : null };
}
