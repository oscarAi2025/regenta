// Regla actual de Regenta (paso 3 de emparejar) en el examen Pasteur → Axa, con casos trampa.
import { readFileSync, writeFileSync } from "node:fs";
import { fichas, parecido } from "/home/claude/regenta/src/lib/factura-proveedor.ts";
const M = "/tmp/claude-0/modelo/fg/";
const d = JSON.parse(readFileSync(M + "datos.json", "utf8"));
const sinT = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const t = (n: string, l: string | null) => sinT((n + " " + (l ?? "")).toLowerCase()).replace(/(\d)[.,](\d)/g, "$1$2").replace(/(\d+)\s*(mg|ml|g|gr|mcg|ui|%)\b/g, "$1$2");
const prods = d.cat.map(([ean, nombre, laboratorio]: string[]) => ({ ean, nombre, laboratorio, t: t(nombre, laboratorio) }));
const casos = [...d.examen.map((p: string[]) => ({ txt: p[1] + " " + (p[2] ?? ""), ean: p[3] })), ...d.ausentes.map((p: string[]) => ({ txt: p[1] + " " + (p[2] ?? ""), ean: null }))];
const r = { bien: 0, mal_otro: 0, mal_trampa: 0, sugerido: 0, nada: 0, trampa_ok: 0 };
const out = [];
for (const c of casos) {
  const ws = fichas(c.txt).filter((w) => !/^\d/.test(w)).sort((a, b) => b.length - a.length).slice(0, 3);
  const todas = fichas(c.txt).slice(0, 10);
  const pre = prods.filter((p: any) => ws.some((w) => p.t.includes(w))).map((p: any) => ({ p, n: todas.filter((w) => p.t.includes(w)).length }))
    .sort((a: any, b: any) => b.n - a.n || a.p.nombre.length - b.p.nombre.length).slice(0, 60);
  const cands = pre.map(({ p }: any) => ({ ean: p.ean, s: parecido(c.txt, p) })).filter((x: any) => x.s >= 0.3).sort((a: any, b: any) => b.s - a.s).slice(0, 4);
  const [a, b] = cands; const auto = a && a.s >= 0.75 && (!b || a.s - b.s >= 0.15);
  if (c.ean === null) r[auto ? "mal_trampa" : "trampa_ok"]++;
  else if (auto) r[a.ean === c.ean ? "bien" : "mal_otro"]++;
  else r[cands.some((x: any) => x.ean === c.ean) ? "sugerido" : "nada"]++;
}
const nP = d.examen.length, nA = d.ausentes.length;
console.log(`presentes ${nP}: acepta solo y bien ${r.bien} (${(100*r.bien/nP).toFixed(1)}%), acepta solo y MAL ${r.mal_otro}, correcto entre 4 sugeridos ${r.sugerido}, no lo encuentra ${r.nada}`);
console.log(`trampas ${nA}: dice «no está» bien ${r.trampa_ok}, acepta un producto falso ${r.mal_trampa} (${(100*r.mal_trampa/nA).toFixed(1)}%)`);
const top4 = (r.bien + r.sugerido) / nP; console.log(`correcto en top-4 o aceptado: ${(100*top4).toFixed(1)}%`);
