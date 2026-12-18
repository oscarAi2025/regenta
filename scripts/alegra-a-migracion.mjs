// Uso: node scripts/alegra-a-migracion.mjs <carpeta con la exportación JSONL de Alegra> <carpeta MIG_DIR>
// La exportación (items, contacts, contacts-deleted, invoices y credit-notes .jsonl) se saca con el conector de Alegra; NUNCA va al repositorio.
// Convierte la exportación cruda de Alegra (JSONL) al formato de la migración de Regenta (MIG_DIR) para Farmagenéricos.
import fs from "node:fs";
const [, , ORIG, DEST] = process.argv;
const leer = (n) => fs.readFileSync(`${ORIG}/${n}`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const BOD = "FARMAGENERICOS";
const tipos = new Set(["CC", "NIT", "CE", "PP", "TI", "PEP"]);
const cf = (it, n) => (it.customFields ?? []).find((c) => c.name === n)?.value ?? null;
const fecha = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
const txt = (v, n) => (v == null ? null : String(v).trim().slice(0, n) || null);

const productos = [];
for (const it of leer("items.jsonl")) {
  const w = (it.inventory?.warehouses ?? []).find((x) => x.name === BOD);
  if (!w) continue;
  const q = Math.max(0, Math.floor(Number(w.availableQuantity ?? 0)));
  const iva = Number((it.tax ?? [])[0]?.percentage ?? 0);
  const ean = String(cf(it, "Código de barras") ?? it.reference ?? "").replace(/\s/g, "");
  const lote = txt(cf(it, "LOTE"), 40), vence = fecha(cf(it, "FECHA VENCIMIENTO"));
  productos.push({ externo_id: String(it.id), nombre: String(it.name).trim().slice(0, 200), ean: /^\d{8,14}$/.test(ean) ? ean : null,
    iva: [0, 5, 19].includes(iva) ? iva : 0, precio_caja: Math.round(Number(it.price?.[0]?.price ?? 0)), activo: it.status === "active",
    unidades: q, lote: q > 0 ? (lote ?? "SIN-LOTE") : lote, vence: q > 0 ? (vence ?? "2099-12-31") : vence,
    costo_unidad: it.inventory?.unitCost != null ? Number(it.inventory.unitCost) : null });
}
const contactos = leer("contacts.jsonl");
const dir = (c) => txt(c.address?.address, 160), ciudad = (c) => txt(c.address?.city, 80);
const plazo = (c) => { const m = /(\d+)/.exec(c.term?.name ?? ""); return m ? Number(m[1]) : null; };
const correo = (e) => (e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e).trim()) ? String(e).trim().slice(0, 160) : null);
const clientes = [], vistos = new Set();
for (const c of contactos) {
  if (!(c.type ?? []).includes("client")) continue;
  const t = c.identificationObject?.type, n = String(c.identificationObject?.number ?? c.identification ?? "").replace(/[^0-9A-Za-z]/g, "");
  if (!tipos.has(t) || !/^[0-9A-Za-z]{3,20}$/.test(n) || vistos.has(t + n)) continue;
  vistos.add(t + n);
  const p = plazo(c);
  clientes.push({ tipo_doc: t, numero_doc: n, dv: /^\d$/.test(String(c.identificationObject?.dv ?? "")) ? String(c.identificationObject.dv) : null,
    nombre: String(c.name).trim().slice(0, 200), email: correo(c.email), telefono: txt(c.phonePrimary ?? c.mobile, 30), direccion: dir(c), ciudad: ciudad(c),
    plazo_dias: p && p >= 1 && p <= 180 ? p : null });
}
// Quien compró con un contacto que en Alegra solo es «proveedor» (INVERSIONES AMADO) también es cliente.
const porId = new Map([...contactos, ...leer("contacts-deleted.jsonl")].map((c) => [String(c.id), c]));
const facturasTodas = leer("invoices.jsonl").filter((v) => v.costCenter?.name === BOD || v.warehouse?.name === BOD);
for (const v of facturasTodas) {
  const c = porId.get(String(v.client?.id)); const t = v.client?.identificationType, n = String(v.client?.identification ?? "").replace(/[^0-9A-Za-z]/g, "");
  if (!tipos.has(t) || !/^[0-9A-Za-z]{3,20}$/.test(n) || vistos.has(t + n)) continue;
  vistos.add(t + n);
  clientes.push({ tipo_doc: t, numero_doc: n, dv: null, nombre: String(v.client.name).trim().slice(0, 200), email: correo(c?.email), telefono: txt(c?.phonePrimary, 30),
    direccion: c ? dir(c) : null, ciudad: c ? ciudad(c) : null, plazo_dias: null });
}
// Alegra tiene contactos de proveedor repetidos (mismo NIT): Regenta los une; se deja uno por NIT.
const nits = new Set();
const proveedores = contactos.filter((c) => (c.type ?? []).includes("provider")).filter((c) => { const k = String(c.identificationObject?.number ?? c.name).replace(/\D/g, "") || c.name; if (nits.has(k)) return false; nits.add(k); return true; }).map((c) => {
  const nit = String(c.identificationObject?.number ?? "").replace(/\D/g, ""), p = plazo(c);
  return { nombre: String(c.name).trim().slice(0, 160), nit: /^\d{5,12}$/.test(nit) ? nit : null, dv: /^\d$/.test(String(c.identificationObject?.dv ?? "")) ? String(c.identificationObject.dv) : null,
    telefono: txt(c.phonePrimary ?? c.mobile, 30), email: correo(c.email), direccion: dir(c), ciudad: ciudad(c), plazo_dias: p != null && p <= 365 ? p : null };
});
const facturas = leer("invoices.jsonl").filter((v) => v.costCenter?.name === BOD || v.warehouse?.name === BOD);
const notasPor = new Map();
for (const n of leer("credit-notes.jsonl")) for (const f of n.invoices ?? []) {
  const l = notasPor.get(String(f.id)) ?? []; l.push({ n, monto: Number(f.amount ?? n.total) }); notasPor.set(String(f.id), l);
}
const estados = { closed: "pagada", open: "por_cobrar", void: "anulada", draft: "borrador" };
const ventas = facturas.map((v) => {
  const ns = notasPor.get(String(v.id)) ?? [];
  const notas = ns.map(({ n, monto }) => ({ numero: String(n.numberTemplate?.fullNumber ?? n.numberTemplate?.number ?? n.id), fecha: fecha(n.date),
    tipo: monto >= Number(v.total) - 1 ? "anulacion" : "devolucion", total: Math.round(monto) }));
  const anulada = notas.some((x) => x.tipo === "anulacion");
  const devuelto = notas.filter((x) => x.tipo === "devolucion").reduce((a, x) => a + x.total, 0);
  const t = v.client?.identificationType;
  return { externo_id: String(v.id), documento: v.numberTemplate?.documentType === "saleTicket" || /^POS/.test(v.numberTemplate?.prefix ?? "") ? "pos" : "factura",
    prefijo: txt(v.numberTemplate?.prefix, 10), numero: Number.isFinite(Number(v.numberTemplate?.number)) ? Number(v.numberTemplate.number) : null,
    fecha_hora: (v.datetime ?? v.date).slice(0, 19), vence: fecha(v.dueDate), cliente_tipo: tipos.has(t) ? t : null,
    cliente_doc: txt(v.client?.identification, 30), cliente_nombre: txt(v.client?.name, 200),
    subtotal: Number(v.subtotal), descuento: Number(v.discount ?? 0), iva: Number(v.tax ?? 0), total: Number(v.total),
    pagado: Number(v.totalPaid ?? 0), saldo: Math.max(0, Number(v.balance ?? 0)), estado: anulada ? "anulada" : (estados[v.status] ?? "pagada"),
    estado_dian: txt(v.emissionStatus ?? v.stamp?.legalStatus, 60), cufe: txt(v.stamp?.cufe, 200), forma_pago: txt(v.paymentMethod, 60),
    lineas: (v.items ?? []).map((l) => ({ producto_externo: l.id ? String(l.id) : null, nombre: String(l.name ?? "").slice(0, 200), cantidad: Number(l.quantity),
      precio: Number(l.price), descuento: Number(l.discount ?? 0), iva_pct: Number((l.tax ?? [])[0]?.percentage ?? 0), total: Number(l.total ?? 0), lote: null, vence: null })),
    devuelto, notas };
});
fs.mkdirSync(DEST, { recursive: true });
for (const [n, d] of Object.entries({ productos, clientes, proveedores, ventas })) fs.writeFileSync(`${DEST}/${n}.json`, JSON.stringify(d));
fs.writeFileSync(`${DEST}/migracion-farmagenericos.json`, JSON.stringify({ productos, clientes, proveedores, ventas }));
console.log(JSON.stringify({ productos: productos.length, con_stock: productos.filter((p) => p.unidades > 0).length, unidades: productos.reduce((a, p) => a + p.unidades, 0),
  clientes: clientes.length, proveedores: proveedores.length, ventas: ventas.length, total: ventas.reduce((a, v) => a + v.total, 0),
  anuladas: ventas.filter((v) => v.estado === "anulada").length, devuelto: ventas.reduce((a, v) => a + v.devuelto, 0),
  por_cobrar: ventas.filter((v) => v.estado === "por_cobrar").length, saldo: ventas.filter((v) => v.estado === "por_cobrar").reduce((a, v) => a + v.saldo, 0) }));
