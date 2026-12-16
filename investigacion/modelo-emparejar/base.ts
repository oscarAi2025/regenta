// Examen del método actual (paso 3 de emparejar: por nombre) con los pares confirmados de Farmagenéricos.
import { readFileSync, writeFileSync } from "node:fs";
import { fichas, parecido } from "/home/claude/regenta/src/lib/factura-proveedor.ts";
const D = "/tmp/claude-0/modelo/datos/";
const pares: [string, string, string, number][] = JSON.parse(readFileSync(D + "pares.json", "utf8"));
const cat: [string, string, string | null, boolean][] = JSON.parse(readFileSync(D + "catalogo.json", "utf8"));
const sinT = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const t = (n: string, l: string | null) => sinT((n + " " + (l ?? "")).toLowerCase()).replace(/(\d)[.,](\d)/g, "$1$2").replace(/(\d+)\s*(mg|ml|g|gr|mcg|ui|%)\b/g, "$1$2");
const prods = cat.map(([id, nombre, laboratorio]) => ({ id, nombre, laboratorio, t: t(nombre, laboratorio) }));
const r = { auto_bien: 0, auto_mal: 0, sugerido: 0, nada: 0 }; const filas: unknown[] = [];
for (const [texto, correcto] of pares) {
  const ws = fichas(texto).filter((w) => !/^\d/.test(w)).sort((a, b) => b.length - a.length).slice(0, 3);
  const todas = fichas(texto).slice(0, 10);
  const pre = prods.filter((p) => ws.some((w) => p.t.includes(w)))
    .map((p) => ({ p, n: todas.filter((w) => p.t.includes(w)).length })).sort((a, b) => b.n - a.n || a.p.nombre.length - b.p.nombre.length).slice(0, 60);
  const cands = pre.map(({ p }) => ({ id: p.id, nombre: p.nombre, puntaje: parecido(texto, p) })).filter((c) => c.puntaje >= 0.3).sort((a, b) => b.puntaje - a.puntaje).slice(0, 4);
  const [a, b] = cands;
  let res: keyof typeof r;
  if (a && a.puntaje >= 0.75 && (!b || a.puntaje - b.puntaje >= 0.15)) res = a.id === correcto ? "auto_bien" : "auto_mal";
  else res = cands.some((c) => c.id === correcto) ? "sugerido" : "nada";
  r[res]++; filas.push({ texto, correcto, res, top: a?.nombre ?? null });
}
const n = pares.length; console.log("casos", n); for (const [k, v] of Object.entries(r)) console.log(k.padEnd(10), v, (100 * v / n).toFixed(1) + "%");
writeFileSync(D + "base-resultado.json", JSON.stringify(filas, null, 1));
