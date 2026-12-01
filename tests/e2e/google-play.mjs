// Insignia oficial «Disponible en Google Play» (01/12/2026): en la portada (héroe y cierre) y en el pie de toda la web
// pública, enlazando a la ficha de la app; carga con alt y alto ≥ 28 px (regla de marca de Google); dentro de la app
// de Android (cookie de modo app) no se ve. Uso: servidor en :4500 → node tests/e2e/google-play.mjs
import { chromium } from "playwright-core";

const B = process.env.BASE ?? "http://localhost:4500";
const FICHA = "https://play.google.com/store/apps/details?id=pro.regenta.android";
let fallos = 0;
const ok = (c, m, x = "") => { console.log(`${c ? "PASS" : "FAIL"} ${m}${x ? " — " + x : ""}`); if (!c) fallos++; };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/opt/pw-browsers/chromium" });

for (const [nombre, vp] of [["escritorio", { width: 1440, height: 900 }], ["celular", { width: 390, height: 844 }]]) {
  const ctx = await b.newContext({ viewport: vp });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/");
  for (const donde of ["hero", "cierre", "pie"]) {
    const a = p.locator(`[data-google-play="${donde}"] a`);
    ok(await a.count() === 1 && await a.getAttribute("href") === FICHA && await a.getAttribute("target") === "_blank", `${nombre}: insignia de Google Play en ${donde} con enlace a la ficha`);
  }
  const img = p.locator('[data-google-play="hero"] img');
  await img.scrollIntoViewIfNeeded();
  const m = await img.evaluate((i) => ({ w: i.naturalWidth, h: i.getBoundingClientRect().height, alt: i.alt }));
  ok(m.w > 0 && m.h >= 28 && m.alt === "Disponible en Google Play", `${nombre}: la insignia carga, con alt y alto ≥ 28 px`, JSON.stringify(m));
  ok(/marcas comerciales de Google LLC/.test(await p.locator("footer").innerText()), `${nombre}: aviso de marca de Google en el pie`);
  await p.goto(B + "/software/pos-drogueria");
  ok(await p.locator('[data-google-play="pie"] a').count() === 1, `${nombre}: la insignia del pie sale también en /software/pos-drogueria`);
  ok(errs.length === 0, `${nombre}: sin errores de JavaScript`, errs.join(" | "));
  await ctx.close();
}

// Dentro de la app de Android no se invita a descargar la app
const app = await b.newContext({ viewport: { width: 390, height: 844 } });
await app.addCookies([{ name: "regenta_app", value: "android", url: B }]);
const pa = await app.newPage();
await pa.goto(B + "/privacidad");
const [total, visibles] = await pa.locator("[data-google-play-enlace]").evaluateAll((as) => [as.length, as.filter((a) => a.offsetParent !== null).length]);
ok(total >= 1 && visibles === 0, "app de Android: la insignia está en la página pero no se ve", `${total} en la página, ${visibles} visibles`);
await app.close();

await b.close();
console.log(fallos ? `\n${fallos} FALLOS` : "\nTodo en verde");
process.exit(fallos ? 1 : 0);
