import "server-only";
import { z } from "zod";
import { ErrorIA } from "./claude";
import { esCargo, fechaIso, loteEnDescripcion, type DocumentoLeido } from "../factura-proveedor";

// Foto o PDF de la factura del proveedor → el mismo DocumentoLeido que da el XML, con Regenta IA (visión).
// La IA solo transcribe lo que ve: no completa, no calcula ni adivina; lo que no se lee queda vacío y lo revisa la persona.

const URL_API = () => (process.env.REGENTA_IA_URL ?? "https://api.anthropic.com") + "/v1/messages";
const MODELO = () => process.env.REGENTA_IA_MODELO_FACTURAS ?? process.env.REGENTA_IA_MODELO ?? "claude-sonnet-5-5";

const HERRAMIENTA = {
  name: "factura_leida",
  description: "Devuelve lo que está escrito en la factura o remisión del proveedor, tal cual se lee.",
  input_schema: {
    type: "object",
    properties: {
      es_factura: { type: "boolean", description: "true si la imagen es una factura, remisión, tiquete o nota de un proveedor con productos" },
      tipo: { type: "string", enum: ["factura", "nota_credito", "nota_debito"] },
      numero: { type: "string", description: "Número de ESTA factura con su prefijo, p. ej. FE-1234 o POSF1003 (el que va junto a «Factura electrónica de venta N.º»). No es el número de la resolución DIAN (18764…), ni el NIT, ni el del pedido o la remisión. Vacío si no se lee" },
      fecha: { type: "string", description: "Fecha de expedición en AAAA-MM-DD" },
      vence_pago: { type: ["string", "null"], description: "Fecha de vencimiento del pago en AAAA-MM-DD, si aparece" },
      cufe: { type: ["string", "null"], description: "CUFE o CUDE completo si aparece escrito" },
      proveedor_nombre: { type: "string", description: "Quien vende (el emisor), no el cliente" },
      proveedor_nit: { type: ["string", "null"], description: "NIT del emisor, solo dígitos y sin dígito de verificación" },
      comprador_nit: { type: ["string", "null"], description: "NIT o documento del cliente/comprador, solo dígitos" },
      lineas: {
        type: "array",
        items: {
          type: "object",
          properties: {
            descripcion: { type: "string", description: "Descripción completa del producto tal cual (incluye lo que diga de lote y vencimiento)" },
            codigo: { type: ["string", "null"], description: "Código del producto o código de barras si aparece" },
            cantidad: { type: "number" },
            precio_unitario: { type: ["number", "null"], description: "Precio unitario SIN IVA, en pesos (sin puntos de miles)" },
            descuento_pct: { type: ["number", "null"] },
            iva_pct: { type: ["number", "null"], description: "0, 5 o 19 si aparece" },
            total_linea: { type: ["number", "null"] },
            lote: { type: ["string", "null"] },
            vence: { type: ["string", "null"], description: "Vencimiento del lote en AAAA-MM-DD" },
          },
          required: ["descripcion", "cantidad"],
        },
      },
      subtotal: { type: ["number", "null"], description: "Subtotal de los productos antes de IVA" },
      iva: { type: ["number", "null"] },
      total: { type: ["number", "null"], description: "Total de la factura ANTES de retenciones (TOTAL FACTURA, TOTAL A PAGAR o subtotal + IVA). No el «valor total» ya descontada la retefuente, reteIVA o reteICA" },
    },
    required: ["es_factura", "lineas"],
  },
} as const;

const fechaOk = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? fechaIso(v.slice(0, 4), v.slice(5, 7), v.slice(8, 10)) : null);
const n = z.number().finite().nullish().catch(null);
const num = (v: unknown) => (typeof v === "string" ? Number(v.replace(/\$|\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")) : v);
const LineaIA = z.object({
  descripcion: z.string().min(1).max(300), codigo: z.string().max(40).nullish().catch(null), cantidad: z.preprocess(num, z.number().finite().positive().max(1_000_000)),
  precio_unitario: z.preprocess(num, z.number().finite()).nullish().catch(null), descuento_pct: z.preprocess(num, z.number().finite()).nullish().catch(null),
  iva_pct: z.preprocess(num, z.number().finite()).nullish().catch(null), total_linea: z.preprocess(num, z.number().finite()).nullish().catch(null),
  lote: z.string().max(40).nullish().catch(null), vence: z.unknown(),
});
const Leida = z.object({
  es_factura: z.boolean().catch(true),
  tipo: z.enum(["factura", "nota_credito", "nota_debito"]).nullish().catch("factura"),
  numero: z.string().max(60).nullish().catch(null), fecha: z.unknown(), vence_pago: z.unknown(), cufe: z.string().max(120).nullish().catch(null),
  proveedor_nombre: z.string().max(160).nullish().catch(null), proveedor_nit: z.string().max(20).nullish().catch(null), comprador_nit: z.string().max(20).nullish().catch(null),
  lineas: z.array(z.unknown()).max(300).transform((xs) => xs.flatMap((x) => { const r = LineaIA.safeParse(x); return r.success ? [r.data] : []; })),
  subtotal: n, iva: n, total: n,
});

export class NoEsFactura extends Error {}

const SISTEMA = "Transcribes facturas de proveedores de droguerías colombianas. Copias exactamente lo que está escrito: no inventas, no completas, no calculas valores que no aparecen. Si un dato no se lee con claridad, lo dejas en null. Los precios en Colombia usan punto para miles: $4.950 son 4950 pesos. Los valores tachados o corregidos a mano: usa el valor final legible.";
const bloque = (datos: Uint8Array, tipo: string) => {
  const b64 = Buffer.from(datos).toString("base64");
  return tipo === "application/pdf" ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } } : { type: "image", source: { type: "base64", media_type: tipo, data: b64 } };
};

/** Forma de la petición que aceptó cada modelo (índice en «intentos»); vive mientras la función siga caliente. */
const FORMA_QUE_FUNCIONA = new Map<string, number>();

/** Llama a Regenta IA con una herramienta y devuelve lo que puso en ella (o el JSON de su texto). */
async function conHerramienta(herramienta: { name: string }, contenido: unknown[]): Promise<unknown> {
  const cuerpo = { model: MODELO(), max_tokens: 8000, system: SISTEMA, tools: [herramienta], tool_choice: { type: "tool", name: herramienta.name }, messages: [{ role: "user", content: contenido }] };
  const pedir = (extra: Record<string, unknown>) => fetch(URL_API(), {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ ...cuerpo, ...extra }),
    signal: AbortSignal.timeout(90000),
  });
  // Según el modelo configurado: (1) herramienta obligatoria sin razonamiento extendido; (2) sin ese campo, si el modelo no
  // lo acepta; (3) herramienta a elección del modelo, si no admite forzarla junto con el razonamiento. Un 400 pasa al siguiente.
  // 02/12/2026: el modelo de producción solo acepta la forma (3) y cada factura se subía tres veces (dos 400 seguidos en
  // el registro como ERROR). Se recuerda qué forma funcionó con cada modelo y las siguientes facturas empiezan por ella.
  const intentos: Record<string, unknown>[] = [{ thinking: { type: "disabled" } }, {}, { tool_choice: { type: "auto" } }];
  const modelo = String(cuerpo.model);
  let r: Response | null = null, ultimo = "";
  for (let i = FORMA_QUE_FUNCIONA.get(modelo) ?? 0; i < intentos.length; i++) {
    r = await pedir(intentos[i]);
    if (r.status !== 400) { if (r.ok) FORMA_QUE_FUNCIONA.set(modelo, i); break; }
    ultimo = await r.text().catch(() => "");
    console.warn("factura IA 400 (se prueba la forma siguiente)", Object.keys(intentos[i]).join(",") || "sin campo", ultimo.slice(0, 200));
  }
  if (!r || !r.ok) {
    const t = r && r.status !== 400 ? await r.text().catch(() => "") : ultimo;
    let m = t.slice(0, 300); try { m = JSON.parse(t)?.error?.message ?? m; } catch {}
    throw new ErrorIA(r?.status ?? 502, m);
  }
  const j = (await r.json()) as { content?: { type: string; name?: string; input?: unknown; text?: string }[] };
  let entrada: unknown = j.content?.find((b) => b.type === "tool_use" && b.name === herramienta.name)?.input;
  if (!entrada) { const t = j.content?.filter((b) => b.type === "text").map((b) => b.text).join("") ?? ""; const m = /\{[\s\S]*\}/.exec(t); try { entrada = m ? JSON.parse(m[0]) : null; } catch { entrada = null; } }
  return entrada;
}

// Solo lotes y vencimientos del PDF de una factura cuyo XML no los trae (p. ej. Distribuciones AXA, Zanecol).
const HERRAMIENTA_LOTES = {
  name: "lotes_leidos",
  description: "Devuelve, por cada producto de la factura, el lote y la fecha de vencimiento tal como están impresos. Si un producto trae varios lotes, una entrada por lote con su cantidad.",
  input_schema: {
    type: "object",
    properties: {
      lineas: { type: "array", items: { type: "object", properties: {
        descripcion: { type: "string", description: "Descripción del producto tal cual" },
        codigo: { type: ["string", "null"], description: "Código o código de barras del producto si aparece" },
        lote: { type: "string" },
        vence: { type: ["string", "null"], description: "Vencimiento del lote en AAAA-MM-DD" },
        cantidad: { type: ["number", "null"], description: "Cantidad de ese lote, si la factura la separa por lote" },
      }, required: ["descripcion", "lote"] } },
    },
    required: ["lineas"],
  },
} as const;
const LoteIA = z.object({ descripcion: z.string().min(1).max(300), codigo: z.string().max(40).nullish().catch(null), lote: z.string().trim().min(1).max(40), vence: z.unknown(), cantidad: z.preprocess(num, z.number().finite().positive()).nullish().catch(null) });

export async function leerLotesDelPdf(pdf: Uint8Array) {
  const entrada = await conHerramienta(HERRAMIENTA_LOTES, [bloque(pdf, "application/pdf"), { type: "text", text: "De esta factura, devuelve con lotes_leidos el lote y el vencimiento de cada producto. Solo lo impreso; si un producto no tiene lote, no lo incluyas." }]);
  const xs = z.object({ lineas: z.array(z.unknown()).max(400) }).safeParse(entrada);
  if (!xs.success) return [];
  return xs.data.lineas.flatMap((x) => { const r = LoteIA.safeParse(x); return r.success ? [{ ...r.data, codigo: r.data.codigo ?? null, cantidad: r.data.cantidad ?? null, vence: fechaOk(r.data.vence), lote: r.data.lote.toUpperCase() }] : []; });
}

/** Lee la imagen (jpeg/png/webp) o el PDF con Regenta IA. Lanza NoEsFactura si no lo es; ErrorIA si la IA falla. */
export async function leerFacturaConIA(datos: Uint8Array, tipo: string): Promise<DocumentoLeido> {
  const entrada = await conHerramienta(HERRAMIENTA, [bloque(datos, tipo), { type: "text", text: "Lee esta factura del proveedor y devuélvela con la herramienta factura_leida. Una línea por producto, en el mismo orden." }]);
  const p = Leida.safeParse(entrada);
  if (!p.success) { console.error("factura IA formato", JSON.stringify(p.error.issues.slice(0, 3))); throw new ErrorIA(502, "La lectura de la factura llegó incompleta"); }
  const d = p.data;
  if (!d.es_factura || !d.lineas.length) throw new NoEsFactura("No se ve una factura con productos en el archivo");
  const nit = (v: string | null | undefined) => (v ? v.replace(/\D/g, "").replace(/^(\d{9})\d$/, "$1") || null : null);
  return {
    tipo: d.tipo ?? "factura", numero: (d.numero ?? "").trim().toUpperCase(), fecha: fechaOk(d.fecha), cufe: d.cufe?.trim() || null, vence_pago: fechaOk(d.vence_pago),
    proveedor: { nombre: d.proveedor_nombre?.trim() || "Proveedor sin nombre", nit: nit(d.proveedor_nit), dv: null },
    comprador: { nombre: null, nit: nit(d.comprador_nit) },
    referencia: null,
    lineas: d.lineas.map((l, k) => {
      const enDesc = loteEnDescripcion(l.descripcion);
      const precio = l.precio_unitario ?? (l.total_linea && l.cantidad ? Math.round((l.total_linea / l.cantidad) * 100) / 100 : null);
      return {
        n: k + 1, codigo: l.codigo?.trim() || null, ean: l.codigo && /^\d{8,14}$/.test(l.codigo.trim()) ? l.codigo.trim() : null,
        descripcion: l.descripcion.replace(/\s+/g, " ").trim(), nombre: enDesc.nombre, cantidad: l.cantidad, precio,
        descuento_pct: Math.min(99.99, Math.max(0, l.descuento_pct ?? 0)), iva_pct: [0, 5, 19].includes(l.iva_pct ?? 0) ? l.iva_pct ?? 0 : 0,
        base: l.total_linea ?? null, lote: (l.lote?.trim().toUpperCase() || enDesc.lote) ?? null, vence: fechaOk(l.vence) ?? enDesc.vence,
        bonificada: l.cantidad > 0 && (l.total_linea === 0 || l.precio_unitario === 0), cargo: esCargo(l.descripcion),
      };
    }),
    totales: { base: d.subtotal ?? null, iva: d.iva ?? null, descuentos: null, total: d.total ?? null },
    origen: "ia",
  };
}
