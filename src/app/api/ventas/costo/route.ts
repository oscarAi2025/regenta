import "@/lib/zod-es";
import { z } from "zod";
import { puede } from "@/lib/sesion";
import { cajaElegida } from "@/lib/caja-elegida";
import { comoUsuario, puestoDeTrabajo, type Tx } from "@/lib/db";
import { conSesion, json } from "@/lib/api";

// Aviso de venta por debajo del costo (migración 063) mientras se arma la venta en la caja. La base hace las mismas cuentas
// que registrar_venta (precio de hoy, descuentos, lotes FEFO de la sede) y es la que bloquea al registrar. A la cajera solo
// se le dice qué líneas están bajo costo: ninguna cifra de costo sale del servidor para ella.

const Cuerpo = z.object({
  lineas: z.array(z.object({ producto_id: z.string().uuid(), presentacion: z.enum(["caja", "unidad"]), cantidad: z.number().int().positive().max(10000), descuento_pct: z.number().min(0).max(99.999999).optional() })).max(200),
  descuento_pct: z.number().min(0).max(99).optional(),
});

// Sin la migración 063 la caja funciona igual, sin aviso. Se mira una vez por proceso (y cada minuto mientras falte).
let lista = false, revisado = 0;
async function hayMigracion(c: Pick<Tx, "query">) {
  if (lista || Date.now() - revisado < 60_000) return lista;
  revisado = Date.now();
  lista = !!(await c.query(`select to_regprocedure('revisar_costo_venta(jsonb)') is not null listo`)).rows[0]?.listo;
  return lista;
}

type Fila = { i: number; producto_id: string; bajo_costo: boolean; perdida_unidad?: number; costo_unidad?: number; costo_con_iva?: number; cobrado_unidad?: number; responsable_iva?: boolean; iva?: number };

export const POST = conSesion(async (s, req) => {
  if (!puede.vender(s.rol)) return json({ error: "Tu usuario no puede vender" }, 403);
  const p = Cuerpo.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Datos de la venta incompletos" }, 400);
  if (!p.data.lineas.length) return json({ lineas: [] });
  const caja = await cajaElegida();
  const filas = await comoUsuario(s, async (c) => {
    if (!(await hayMigracion(c))) return [] as Fila[];
    const puesto = await puestoDeTrabajo(c, s.empresa, caja);
    const r = (await c.query(`select revisar_costo_venta($1) r`, [{ ...p.data, empresa_id: s.empresa, sede_id: puesto.sede_id }])).rows[0].r as { lineas: Fila[] };
    return r.lineas ?? [];
  });
  const gerencia = s.rol === "dueno" || s.rol === "admin";
  // La base ya no manda cifras a la cajera; aquí se vuelve a recortar por si acaso.
  return json({
    lineas: filas.map((f) => gerencia
      ? { i: f.i, producto_id: f.producto_id, bajo_costo: true, perdida_unidad: Number(f.perdida_unidad), costo_unidad: Number(f.costo_unidad), costo_con_iva: Number(f.costo_con_iva), cobrado_unidad: Number(f.cobrado_unidad), responsable_iva: !!f.responsable_iva, iva: Number(f.iva) }
      : { i: f.i, producto_id: f.producto_id, bajo_costo: true }),
  });
});
