import "server-only";
import type { Tx } from "./db";
import { dvNit } from "./validar";

/** Crea una droguería lista para usar: empresa, sede principal, caja 1 y numeraciones de prueba (POS, factura y nota
 *  crédito) hasta que se cargue la resolución real de la DIAN. Lo usan el alta al pagar y la prueba gratis.
 *  `nit` llega sin dígito de verificación. Devuelve el id de la empresa. */
export async function crearDrogueria(c: Tx, d: { nit: string; empresa: string; plan: string; telefono: string; email: string; pruebaDias?: number }) {
  const e = (await c.query(
    `insert into empresas (nit, dv, razon_social, nombre_comercial, plan, telefono, email${d.pruebaDias ? ", prueba_hasta" : ""})
     values ($1, $2, $3, $4, $5, $6, $7${d.pruebaDias ? ", current_date + $8::int" : ""}) returning id`,
    [d.nit, dvNit(d.nit), d.empresa.toUpperCase(), d.empresa, d.plan, d.telefono, d.email, ...(d.pruebaDias ? [d.pruebaDias] : [])])).rows[0].id as string;
  const sede = (await c.query(`insert into sedes (empresa_id, nombre) values ($1, 'Principal') returning id`, [e])).rows[0].id;
  await c.query(`insert into cajas (empresa_id, sede_id, nombre) values ($1, $2, 'Caja 1')`, [e, sede]);
  // Numeraciones de prueba: deja usar Regenta desde hoy; los documentos salen marcados como pruebas hasta que se carga la
  // resolución real de la DIAN en la consola (Facturación electrónica).
  for (const [tipo, prefijo] of [["pos", "PRPOS"], ["factura", "PRFE"], ["nota_credito", "PRNC"]])
    await c.query(`insert into resoluciones_dian (empresa_id, tipo, prefijo, desde, hasta, actual, pruebas) values ($1, $2, $3, 1, 1000000, 0, true)`, [e, tipo, prefijo]);
  return e;
}
