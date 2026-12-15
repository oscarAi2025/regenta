// Recorrido real en el navegador: entrar como cajera, buscar, agregar por caja y por unidad, cobrar en efectivo,
// ver el cambio y el tiquete aceptado; permisos de la cajera; inventario del dueño. Capturas en escritorio y móvil.
// Uso: servidor en :4500 (REGENTA_DEMO=1) → node tests/e2e/caja.mjs
import { chromium, devices } from "playwright-core";
import { mkdirSync } from "node:fs";

const B = process.env.BASE ?? "http://localhost:4500";
const OUT = process.env.OUT ?? "test-results";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/opt/pw-browsers/chromium" });

// Las pruebas funcionales entran a la demo sin las ofertas del embudo (las prueba embudo.mjs).
{ const nc = b.newContext.bind(b); b.newContext = async (o) => { const c = await nc(o); await c.addInitScript(() => { try { sessionStorage.setItem("regenta_demo_v1", JSON.stringify({ hechos: [], ofertas: ["prueba", "prueba"], cerrada: true, inicio: Date.now() })); } catch {} }); return c; }; }
let fallos = 0;
const ok = (c, m, x = "") => { console.log(`${c ? "PASS" : "FAIL"} ${m}${x ? " — " + x : ""}`); if (!c) fallos++; };

async function entrar(ctx, quien) {
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(B + "/entrar");
  await p.getByRole("button", { name: new RegExp(quien) }).click();
  await p.waitForURL(/\/(caja|inicio)/);
  await p.waitForLoadState("networkidle"); // sin esto, con el servidor recién arrancado se pierden las primeras teclas (hidratación)
  return { p, errs };
}

// ── Cajera en escritorio
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const { p, errs } = await entrar(ctx, "Laura");
  ok(p.url().endsWith("/caja"), "la cajera entra directo a la caja");
  await p.waitForLoadState("networkidle"); // lección 02/11: escribir antes de hidratar pierde teclas
  await p.screenshot({ path: `${OUT}/caja-vacia.png` });
  // 10/12/2026: mientras la búsqueda no ha respondido no se dice «No hay productos» (antes salía al teclear, 3 de 3).
  await p.evaluate(() => { window.__noHay = false; window.__obs = new MutationObserver(() => { if (/No hay productos con/.test(document.body.innerText)) window.__noHay = true; }); window.__obs.observe(document.body, { subtree: true, childList: true, characterData: true }); });
  await p.keyboard.type("acetaminofen forte mk"); // uno con cajas de sobra (la prueba vende una caja)
  await p.waitForSelector('[aria-label="Resultados"] [data-resultado]');
  ok(!(await p.evaluate(() => { window.__obs.disconnect(); return window.__noHay; })), "al teclear no aparece «No hay productos» antes de la respuesta");
  const n = await p.locator('[data-resultado]').count();
  ok(n > 0, "la búsqueda devuelve productos", `${n}`);
  await p.screenshot({ path: `${OUT}/caja-busqueda.png` });
  // …y cuando la búsqueda responde vacía, sí lo dice
  {
    const antes = await p.locator("#buscar").inputValue();
    await p.locator("#buscar").fill("zzzproductoquenoexiste");
    ok(await p.getByText(/No hay productos con «zzzproductoquenoexiste»/).waitFor({ timeout: 5000 }).then(() => true, () => false), "búsqueda sin resultados: dice «No hay productos»");
    await p.locator("#buscar").fill(antes);
    await p.locator('[aria-label="Resultados"] [data-resultado]').first().waitFor();
  }
  await p.keyboard.press("Enter"); // agrega por caja el primero
  ok(await p.locator('aside[aria-label="Venta actual"] li').count() === 1, "Enter agrega el producto a la tirilla");
  // El mismo texto otra vez de golpe (como un lector que escanea dos veces el mismo código): tampoco «No hay productos»
  {
    await p.evaluate(() => { window.__noHay = false; window.__obs = new MutationObserver(() => { if (/No hay productos con/.test(document.body.innerText)) window.__noHay = true; }); window.__obs.observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await p.locator("#buscar").fill("acetaminofen forte mk");
    await p.waitForSelector('[aria-label="Resultados"] [data-resultado]');
    ok(!(await p.evaluate(() => { window.__obs.disconnect(); return window.__noHay; })), "repetir la misma búsqueda no dice «No hay productos» antes de la respuesta");
    await p.locator("#buscar").fill("");
  }
  // segundo producto: por unidad si se puede
  await p.keyboard.type("x 100");
  await p.waitForSelector('[aria-label="Resultados"] [data-resultado]');
  const unidad = p.locator("[data-resultado]").first().getByRole("button", { name: /Unidad/ });
  if (await unidad.count()) { await unidad.click(); ok(true, "agrega por unidad"); } else { await p.keyboard.press("Enter"); }
  const totalTexto = await p.locator('aside[aria-label="Venta actual"]').getByText(/^\$[\d.]+$/).last().textContent();
  const total = Number(totalTexto.replace(/\D/g, ""));
  ok(total > 0, "la tirilla muestra el total", totalTexto);
  await p.screenshot({ path: `${OUT}/caja-tirilla.png` });
  await p.keyboard.press("F9");
  await p.waitForSelector("#recibido");
  const billete = Math.ceil((total + 1) / 50000) * 50000;
  await p.fill("#recibido", String(billete));
  await p.screenshot({ path: `${OUT}/caja-cobro.png` });
  await p.getByRole("button", { name: /Confirmar/ }).click();
  await p.waitForSelector("text=Venta registrada", { timeout: 15000 });
  const cambio = Number((await p.locator("text=Cambio").locator("..").textContent()).replace(/\D/g, ""));
  ok(cambio === billete - total, "el cambio es correcto", `${cambio} = ${billete} − ${total}`);
  ok(await p.getByText("Tiquete POS electrónico aceptado").count() === 1, "el tiquete POS sale aceptado (emisor simulado)");
  await p.screenshot({ path: `${OUT}/caja-hecha.png` });
  await p.keyboard.press("Enter");
  ok(await p.getByText("Escanea o busca un producto para empezar").count() === 1, "Enter abre una venta nueva");
  // Permisos de la cajera
  const r = await p.request.get(B + "/inventario");
  ok(r.ok(), "la cajera puede consultar el inventario");
  await p.goto(B + "/inventario?ver=todos");
  ok(await p.getByText("Inventario a costo").count() === 0, "la cajera no ve el valor a costo");
  ok(!(await p.content()).includes("/und</li>") , "la cajera no ve costos por lote");
  ok(errs.length === 0, "sin errores de JavaScript", errs.join(" | "));
  await ctx.close();
}

// ── Dueño: inventario con costos
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const { p, errs } = await entrar(ctx, "Carlos");
  await p.goto(B + "/inventario");
  ok(await p.getByText("Inventario a costo").count() === 1, "el dueño ve el inventario a costo");
  ok(await p.locator("tbody tr").count() > 0, "lista de lotes que vencen en 90 días");
  await p.screenshot({ path: `${OUT}/inventario-dueno.png`, fullPage: false });
  ok(errs.length === 0, "sin errores de JavaScript (dueño)", errs.join(" | "));
  await ctx.close();
}

// ── Venta por debajo del costo (063): la cajera ve el aviso sin cifras y no cobra; el dueño ve la pérdida y confirma a propósito
/** Agrega el primer resultado y le pone a mano el 40 % de su precio (la demo tiene costos ≈ 70 % del precio). */
async function agregarYBajarPrecio(p, texto, fraccion = 0.4) {
  await p.locator("#buscar").fill(texto);
  await p.locator('[aria-label="Resultados"] [data-resultado]').first().waitFor();
  await p.keyboard.press("Enter");
  const li = p.locator('aside[aria-label="Venta actual"] li').first();
  const etiqueta = await li.getByRole("button", { name: /Cambiar el precio/ }).getAttribute("aria-label");
  const precio = Number(/\$([\d.]+)/.exec(etiqueta ?? "")?.[1].replace(/\./g, "") ?? 0);
  await li.getByRole("button", { name: "Cambiar precio" }).click();
  await li.getByRole("textbox", { name: /^Precio de/ }).fill(String(Math.round(precio * fraccion)));
  await p.keyboard.press("Enter");
  return li;
}
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const { p, errs } = await entrar(ctx, "Laura");
  const li = await agregarYBajarPrecio(p, "acetaminofen forte mk");
  ok(await li.getByText("Este precio está por debajo del costo").waitFor({ timeout: 8000 }).then(() => true, () => false), "cajera: la línea bajo costo se marca en rojo con el aviso");
  ok(await li.evaluate((e) => e.hasAttribute("data-bajo-costo")), "cajera: la línea queda marcada");
  const aviso = await li.locator('[role="status"]').textContent();
  ok(!/\$/.test(aviso ?? ""), "cajera: el aviso no muestra ninguna cifra de costo", aviso ?? "");
  ok(await p.getByRole("button", { name: /^Cobrar/ }).first().isDisabled(), "cajera: no puede cobrar la venta bajo costo");
  ok(await p.getByText(/pide al dueño o al administrador que hagan la venta/).count() > 0, "cajera: se le dice qué hacer");
  ok(await p.getByRole("button", { name: "Vender bajo costo a propósito" }).count() === 0, "cajera: no tiene el botón de confirmar");
  // La API no le da cifras de costo a la cajera
  const id = await p.evaluate(async () => (await (await fetch("/api/productos?q=acetaminofen%20forte%20mk")).json()).productos[0].id);
  const r = await p.request.post(B + "/api/ventas/costo", { data: { lineas: [{ producto_id: id, presentacion: "caja", cantidad: 1, descuento_pct: 95 }] } });
  const j = await r.json();
  ok(r.ok() && j.lineas?.length === 1 && Object.keys(j.lineas[0]).sort().join(",") === "bajo_costo,i,producto_id", "cajera: /api/ventas/costo solo dice «bajo costo», sin cifras", JSON.stringify(j));
  await p.screenshot({ path: `${OUT}/caja-bajo-costo-cajera.png` });
  await li.getByRole("button", { name: /^Quitar (?!descuento)/ }).click();
  ok(errs.length === 0, "sin errores de JavaScript (bajo costo, cajera)", errs.join(" | "));
  await ctx.close();
}
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const { p, errs } = await entrar(ctx, "Carlos");
  await p.goto(B + "/caja"); await p.waitForLoadState("networkidle");
  const li = await agregarYBajarPrecio(p, "acetaminofen forte mk");
  const texto = li.getByText(/Vendes por debajo del costo: pierdes \$[\d.]+ por (caja|unidad)/);
  ok(await texto.waitFor({ timeout: 8000 }).then(() => true, () => false), "dueño: ve cuánto pierde por caja o unidad");
  ok(await li.getByText(/Para no perder, cobra desde \$[\d.]+/).count() === 1, "dueño: ve el mínimo que cubre el costo");
  const cobrar = p.getByRole("button", { name: /^Cobrar/ }).first();
  ok(await cobrar.isDisabled(), "dueño: sin confirmar no se cobra");
  await p.keyboard.press("F9");
  ok(await p.locator("#recibido").count() === 0, "dueño: F9 no abre el cobro sin confirmar");
  // El servidor también lo exige: la misma venta por la API sin confirmar se rechaza con un mensaje claro
  const id = await p.evaluate(async () => (await (await fetch("/api/productos?q=acetaminofen%20forte%20mk")).json()).productos[0].id);
  const r = await p.request.post(B + "/api/ventas", { data: { idem_key: crypto.randomUUID(), tipo_doc: "pos", lineas: [{ producto_id: id, presentacion: "caja", cantidad: 1, descuento_pct: 98 }], pagos: [{ medio: "efectivo", valor: 1000000 }] } });
  const jr = await r.json();
  ok(r.status() === 422 && /confirma a propósito/.test(jr.error ?? ""), "la API rechaza la venta bajo costo sin confirmar", `${r.status()} ${jr.error}`);
  await p.screenshot({ path: `${OUT}/caja-bajo-costo-dueno.png` });
  await p.getByRole("button", { name: "Vender bajo costo a propósito" }).click();
  ok(await p.getByText(/Confirmada a propósito/).count() === 1, "dueño: la confirmación se ve");
  ok(await cobrar.isEnabled(), "dueño: confirmada, se puede cobrar");
  await p.keyboard.press("F9");
  await p.waitForSelector("#recibido");
  await p.getByRole("button", { name: /Confirmar/ }).click();
  ok(await p.waitForSelector("text=Venta registrada", { timeout: 15000 }).then(() => true, () => false), "dueño: la venta bajo costo confirmada se registra");
  await p.keyboard.press("Enter");
  await p.goto(B + "/bitacora?tipo=precio"); await p.waitForLoadState("networkidle");
  ok(await p.getByText("Venta por debajo del costo").first().waitFor({ timeout: 8000 }).then(() => true, () => false), "la bitácora del dueño la muestra");
  ok(await p.getByText(/Confirmada a propósito\./).count() > 0, "la bitácora dice que fue a propósito");
  ok(errs.length === 0, "sin errores de JavaScript (bajo costo, dueño)", errs.join(" | "));
  await ctx.close();
}
{
  const ctx = await b.newContext({ ...devices["iPhone 13"] });
  const { p, errs } = await entrar(ctx, "Carlos");
  await p.goto(B + "/caja"); await p.waitForLoadState("networkidle");
  const li = await agregarYBajarPrecio(p, "acetaminofen forte mk");
  ok(await li.getByText(/Vendes por debajo del costo/).waitFor({ timeout: 8000 }).then(() => true, () => false), "móvil: el aviso sale en la línea");
  const boton = p.getByRole("button", { name: "Vender bajo costo a propósito" });
  await boton.scrollIntoViewIfNeeded();
  const caja = await boton.boundingBox();
  ok(caja && caja.height >= 44 && caja.x >= 0 && caja.x + caja.width <= 390, "móvil: el botón de confirmar cabe y se toca bien", JSON.stringify(caja));
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth - screen.width);
  ok(ancho <= 0, "móvil: sin desborde horizontal con el aviso", `${ancho}px`);
  await p.screenshot({ path: `${OUT}/movil-bajo-costo.png`, fullPage: true });
  await li.getByRole("button", { name: /^Quitar (?!descuento)/ }).click();
  ok(errs.length === 0, "sin errores de JavaScript (bajo costo, móvil)", errs.join(" | "));
  await ctx.close();
}

// ── Bodega: no puede entrar a la caja
{
  const ctx = await b.newContext();
  const { p } = await entrar(ctx, "Andrés");
  await p.goto(B + "/caja"); await p.waitForLoadState("networkidle");
  await p.waitForURL(/\/inventario/, { timeout: 10000 }).catch(() => {});
  ok(new URL(p.url()).pathname === "/inventario", "bodega no entra a la caja");
  const r = await p.request.post(B + "/api/ventas", { data: { idem_key: crypto.randomUUID(), tipo_doc: "pos", lineas: [{ producto_id: crypto.randomUUID(), presentacion: "caja", cantidad: 1 }], pagos: [{ medio: "efectivo", valor: 1000 }] } });
  ok(r.status() === 403 || r.status() === 422, "la API de ventas rechaza a bodega", `${r.status()}`);
  await ctx.close();
}

// ── Sin sesión
{
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  const r = await p.request.get(B + "/api/productos?q=a");
  ok(r.status() === 401, "la búsqueda exige sesión");
  await p.goto(B + "/caja"); await p.waitForLoadState("networkidle");
  ok(p.url().endsWith("/entrar"), "sin sesión, la caja manda a entrar");
  await ctx.close();
}

// ── Móvil
{
  const ctx = await b.newContext({ ...devices["iPhone 13"] });
  const { p, errs } = await entrar(ctx, "Laura");
  await p.locator("#buscar").fill("ibuprofeno");
  await p.waitForSelector('[aria-label="Resultados"] [data-resultado]');
  await p.screenshot({ path: `${OUT}/movil-busqueda.png` });
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(ancho <= 0, "sin desborde horizontal en móvil", `${ancho}px`);
  await p.locator("[data-resultado]").first().getByRole("button").first().click();
  const barra = p.locator("div.fixed").filter({ hasText: "ver venta" });
  ok(await barra.isVisible(), "móvil: barra fija con el total al agregar");
  await p.screenshot({ path: `${OUT}/movil-barra.png` });
  await barra.getByRole("button", { name: "Cobrar" }).click();
  await p.getByRole("button", { name: "Nequi" }).click();
  await p.getByRole("button", { name: /Confirmar/ }).click();
  await p.waitForSelector("text=Venta registrada", { timeout: 15000 });
  ok(true, "móvil: venta cobrada con Nequi");
  await p.screenshot({ path: `${OUT}/movil-hecha.png` });
  await p.goto(B + "/entrar").catch(() => {});
  ok(errs.length === 0, "sin errores de JavaScript (móvil)", errs.join(" | "));
  await ctx.close();
}
{
  const ctx = await b.newContext({ ...devices["iPhone 13"] });
  const p = await ctx.newPage();
  await p.goto(B + "/entrar");
  await p.screenshot({ path: `${OUT}/movil-entrar.png`, fullPage: true });
  const ctx2 = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p2 = await ctx2.newPage();
  await p2.goto(B + "/entrar");
  await p2.screenshot({ path: `${OUT}/entrar.png` });
  await ctx.close(); await ctx2.close();
}

await b.close();
console.log(`\n${fallos} fallos`);
process.exit(fallos ? 1 : 0);
