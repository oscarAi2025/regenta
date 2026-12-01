import type { Tx } from "./db";

/**
 * ¿Es la misma factura del proveedor? (01/12/2026, Carlos: «no se podían subir, daban duplicadas»).
 * Misma regla que la base (migración 060, factura_ya_registrada):
 *  · el mismo CUFE (con cualquier proveedor), o
 *  · el mismo número (solo letras y cifras) con el mismo proveedor, salvo que las dos tengan fecha y sea distinta, o las
 *    dos tengan CUFE y sea distinto (entonces son dos facturas que comparten número).
 * Un número sin cifras (p. ej. solo «FE») no identifica una factura.
 */
export const claveFactura = (t: string | null | undefined) => (t ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Un número de factura creíble: con cifras, no muy largo y que no sea el de la resolución DIAN (13 cifras o más seguidas). */
export const numeroConfiable = (t: string | null | undefined) => {
  const k = claveFactura(t);
  return /\d/.test(k) && k.length <= 30 && !/^\d{13,}$/.test(k);
};

type Doc = { numero: string | null; fecha: string | null; cufe: string | null };
type Fila = { id: string; numero: number; numero_factura: string; fecha_factura: string | null; cufe_proveedor: string | null };

export function esMismaFactura(nueva: Doc, vieja: Fila) {
  const a = nueva.cufe?.trim().toLowerCase() || null, b = vieja.cufe_proveedor?.trim().toLowerCase() || null;
  if (a && b) return a === b;
  if (!/\d/.test(claveFactura(nueva.numero)) || claveFactura(nueva.numero) !== claveFactura(vieja.numero_factura)) return false;
  return !(nueva.fecha && vieja.fecha_factura && nueva.fecha.slice(0, 10) !== vieja.fecha_factura.slice(0, 10));
}

/** La compra vigente que ya es esta factura, o null. */
export async function facturaYaRegistrada(c: Tx, empresa: string, proveedor: string | null, d: Doc): Promise<{ id: string; numero: number } | null> {
  const cufe = d.cufe?.trim() || null;
  if (cufe) {
    const r = (await c.query(`select id, numero from compras where empresa_id = $1 and lower(cufe_proveedor) = lower($2) and estado <> 'anulada' limit 1`, [empresa, cufe])).rows[0];
    if (r) return r;
  }
  if (!proveedor || !/\d/.test(claveFactura(d.numero))) return null;
  const filas = (await c.query(`select id, numero, numero_factura, fecha_factura::text, cufe_proveedor from compras
     where empresa_id = $1 and proveedor_id = $2 and estado <> 'anulada' and regexp_replace(upper(numero_factura), '[^A-Z0-9]', '', 'g') = $3
     order by creado desc`, [empresa, proveedor, claveFactura(d.numero)])).rows as Fila[];
  const f = filas.find((x) => esMismaFactura(d, x));
  return f ? { id: f.id, numero: f.numero } : null;
}
