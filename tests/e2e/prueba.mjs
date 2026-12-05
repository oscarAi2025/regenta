// Prueba gratis con la propia droguería (05/12/2026): /prueba crea droguería + dueño sin tarjeta y lo deja dentro, con la
// franja de días; correo de bienvenida y aviso a la gerencia; correo y NIT repetidos se frenan; la tarea avisa antes del
// fin y pasa a modo consulta al terminar; pagar (Wompi) la reactiva y termina la prueba. Además: aviso a la gerencia
// cuando un prospecto conocido vuelve a la demo, salida de la demo hacia la prueba y la sección «Cámbiate».
// Servidor: REGENTA_DEMO=1 REGENTA_CABECERA_IP=x-real-ip REGENTA_CRON_KEY=… y las llaves Wompi de prueba de pagos.mjs
// (WOMPI_API_URL=http://localhost:4602). Uso: BASE=… DATABASE_URL=… node tests/e2e/prueba.mjs
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import pg from "pg";
import { chromium } from "playwright-core";

const B = process.env.BASE ?? "http://localhost:4500", CRON = process.env.REGENTA_CRON_KEY ?? "cron-prueba-0123456789abcdef0123456789";
const OUT = process.env.CAPTURAS ?? "/tmp/claude-0/capturas";
let fallos = 0;
const ok = (c, m, x = "") => { console.log(`${c ? "PASS" : "FAIL"} ${m}${x ? " — " + x : ""}`); if (!c) fallos++; };
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const q1 = async (sql, v = []) => (await pool.query(sql, v)).rows[0];
const S = String(Date.now()).slice(-7);
const IP = `10.88.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const NIT = `9${S}1`.slice(0, 9), EMAIL = `prueba${S}@regenta.test`, CLAVE = "MiDrogueria2026";
const tarea = () => fetch(`${B}/api/tareas?operacion=1`, { method: "POST", headers: { authorization: `Bearer ${CRON}` } }).then((r) => r.json());

const WOMPI = new Map();
const mock = createServer((req, res) => {
  const t = WOMPI.get(decodeURIComponent((req.url ?? "").split("/transactions/")[1] ?? ""));
  res.writeHead(t ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(t ? { data: t } : { error: { type: "NOT_FOUND_ERROR" } }));
}).listen(Number(process.env.WOMPI_MOCK_PUERTO ?? 4602));

const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/opt/pw-browsers/chromium" });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, extraHTTPHeaders: { "x-real-ip": IP } });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message));

// ── Salida de la demo hacia la prueba, con los datos que dejó al entrar
await p.goto(B + "/");
await p.evaluate(() => sessionStorage.setItem("regenta_demo_datos", JSON.stringify({ drogueria: "Droguería Prueba Gratis", nombre: "Ana Prueba", telefono: "3001112233" })));
await p.goto(B + "/demo/gracias");
const salida = p.getByRole("link", { name: /Probar 14 días con mi droguería/ }).first();
ok(await salida.isVisible(), "la salida de la demo ofrece la prueba gratis");
await Promise.all([p.waitForURL(/\/prueba/), salida.click()]);
await p.waitForFunction(() => (document.querySelector("#p-drogueria")?.value ?? "") !== "", null, { timeout: 8000 }).catch(() => {});
ok(await p.locator("#p-drogueria").inputValue() === "Droguería Prueba Gratis" && await p.locator("#p-nombre").inputValue() === "Ana Prueba", "el formulario llega con los datos que dejó al entrar a la demo");
ok(/no van a la DIAN/.test(await p.locator("main").innerText()), "/prueba explica que sigue facturando con su programa");

// ── Crear la prueba
await p.fill("#p-nit", NIT); await p.fill("#p-email", EMAIL); await p.fill("#p-clave", "corta1");
await p.getByRole("checkbox", { name: /Acepto los términos/ }).check();
await p.getByRole("button", { name: /Empezar mis 14 días gratis/ }).click();
ok(/al menos 10 caracteres/.test(await p.locator("#p-error").innerText()), "contraseña débil: lo dice antes de enviar");
await p.fill("#p-clave", CLAVE);
await p.screenshot({ path: `${OUT}/prueba-formulario.png`, fullPage: true });
await Promise.all([p.waitForURL(/\/inicio/, { timeout: 30000 }), p.getByRole("button", { name: /Empezar mis 14 días gratis/ }).click()]);
const franja = p.getByText(/Prueba gratis · Te quedan 14 días/);
ok(await franja.isVisible(), "queda dentro de SU droguería con la franja de 14 días");
ok(await p.getByRole("link", { name: "Activar mi plan" }).isVisible(), "la franja ofrece activar el plan");
ok(/Droguería Prueba Gratis/.test(await p.locator("header").innerText()), "la cabecera es la de su droguería, no la demo");
await p.screenshot({ path: `${OUT}/prueba-inicio.png` });

const e = await q1(`select e.id, e.plan, e.prueba_hasta - current_date dias, e.estado, (select count(*)::int from resoluciones_dian r where r.empresa_id = e.id and r.pruebas) res
  from empresas e where nit = $1`, [NIT]);
ok(e && e.plan === "pro" && Number(e.dias) === 14 && e.res === 3, "empresa Pro con 14 días y numeraciones de pruebas", JSON.stringify(e));
const sol = await q1(`select origen from solicitudes_demo where email = $1`, [EMAIL]);
ok(sol?.origen?.startsWith("prueba-14-dias"), "queda como prospecto en la consola", sol?.origen);
ok(!!await q1(`select 1 from correos where clave = $1`, [`prueba:${e.id}:bienvenida`]) && !!await q1(`select 1 from correos where clave = $1`, [`aviso:prueba:${e.id}:bienvenida`]), "bienvenida al dueño y aviso a la gerencia");
ok(!await q1(`select 1 from correos where clave like $1`, [`embudo:%`]) || !await q1(`select 1 from correos c join solicitudes_demo s on c.clave like 'embudo:' || s.id || ':%' where s.email = $1`, [EMAIL]), "sin embudo comercial (ya es cliente en prueba)");

// ── Repetidos (otro navegador, sin sesión)
const otra = async (datos) => fetch(B + "/api/prueba", { method: "POST", headers: { "content-type": "application/json", origin: B, "x-real-ip": IP },
  body: JSON.stringify({ nombre: "Otro", drogueria: "Otra", nit: "8001234567", telefono: "3001234567", email: `otro${S}@regenta.test`, clave: CLAVE, acepta: true, ...datos }) });
let r = await otra({ email: EMAIL }); let j = await r.json();
ok(r.status === 409 && j.entrar && /Ya tienes una cuenta/.test(j.error), "correo repetido: lo manda a entrar", j.error);
r = await otra({ nit: NIT }); j = await r.json();
ok(r.status === 409 && /ya está en Regenta/.test(j.error), "NIT repetido: no crea otra droguería", j.error);
r = await fetch(B + "/api/prueba", { method: "POST", headers: { "content-type": "application/json", origin: "https://otro-sitio.example" }, body: "{}" });
ok(r.status === 403, "otro sitio no puede crear pruebas");

// ── Fin de la prueba: aviso 3 días antes y modo consulta al terminar
await pool.query(`update empresas set prueba_hasta = (now() at time zone 'America/Bogota')::date + 2 where id = $1`, [e.id]);
await tarea();
ok(!!await q1(`select 1 from correos where clave = $1`, [`prueba:${e.id}:por-terminar:${EMAIL}`]), "aviso de prueba por terminar");
await p.reload();
ok(await p.getByText(/Prueba gratis · Te quedan 2 días/).isVisible(), "la franja cuenta los días que quedan");
await pool.query(`update empresas set prueba_hasta = (now() at time zone 'America/Bogota')::date - 1 where id = $1`, [e.id]);
await tarea();
const fin = await q1(`select estado, suspension from empresas where id = $1`, [e.id]);
ok(fin.estado === "suspendida" && fin.suspension === "impago", "al terminar sin pagar pasa a modo consulta", JSON.stringify(fin));
ok(!!await q1(`select 1 from correos where clave = $1`, [`prueba:${e.id}:terminada:${EMAIL}`]), "correo de prueba terminada");
await ctx.clearCookies();
await p.goto(B + "/entrar"); await p.fill("#a-email", EMAIL); await p.fill("#a-clave", CLAVE);
await Promise.all([p.waitForURL(/cuenta-suspendida/, { timeout: 20000 }), p.getByRole("button", { name: "Entrar", exact: true }).click()]);
ok(/Terminó la prueba gratis/.test(await p.locator("main").innerText()), "modo consulta con el texto de la prueba");
ok(await p.getByRole("link", { name: "Activar mi plan" }).isVisible(), "ofrece activar el plan");
await p.screenshot({ path: `${OUT}/prueba-terminada.png`, fullPage: true });

// ── Pagar desde la cuenta: el pago queda ligado, reactiva y termina la prueba
const tel = await q1(`select telefono from empresas where id = $1`, [e.id]);
const cookies = (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
r = await fetch(B + "/api/pagos", { method: "POST", headers: { "content-type": "application/json", origin: B, "x-real-ip": IP, cookie: cookies },
  body: JSON.stringify({ plan: "pro", periodo: "mes", proveedor: "wompi", nombre: "Ana Prueba", empresa: "Droguería Prueba Gratis", nit: NIT, email: EMAIL, telefono: tel.telefono, acepta: true }) });
j = await r.json();
ok(r.status === 201 && j.referencia, "orden de pago desde la cuenta en consulta", String(r.status));
const ligada = await q1(`select empresa_id, monto from pagos_suscripcion where referencia = $1`, [j.referencia]);
ok(ligada?.empresa_id === e.id, "el pago queda ligado a su droguería");
const sha = (s) => createHash("sha256").update(s).digest("hex");
const tx = { id: `55555-${S}-1`, reference: j.referencia, status: "APPROVED", amount_in_cents: Number(ligada.monto) * 100, currency: "COP", payment_method_type: "PSE" };
WOMPI.set(tx.id, tx);
const ev = { event: "transaction.updated", data: { transaction: tx }, signature: { properties: ["transaction.id", "transaction.status", "transaction.amount_in_cents"] }, timestamp: Math.floor(Date.now() / 1000) };
ev.signature.checksum = sha(`${tx.id}${tx.status}${tx.amount_in_cents}${ev.timestamp}test_events_prueba`);
r = await fetch(B + "/api/pagos/wompi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(ev) });
const pago = await q1(`select e.estado, e.suspension, e.prueba_hasta, e.plan from empresas e where e.id = $1`, [e.id]);
ok(r.status === 200 && pago.estado === "activa" && pago.suspension === null && pago.prueba_hasta === null && pago.plan === "pro", "al pagar: activa, sin prueba y con su plan", JSON.stringify(pago));

// ── Vuelve a la demo un prospecto conocido: aviso a la gerencia (una vez por persona y día)
const IP2 = `10.89.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const ctx2 = await b.newContext({ viewport: { width: 1280, height: 800 }, extraHTTPHeaders: { "x-real-ip": IP2 } });
const v = await ctx2.newPage();
const entrarDemo = async (datos) => {
  await v.goto(B + "/"); await v.getByRole("button", { name: "Probar gratis ahora" }).first().click();
  const d = v.getByRole("dialog");
  if (datos) { await d.locator("input[name=nombre]").fill("Luis Vuelve"); await d.locator("input[name=drogueria]").fill(`Droguería Vuelve ${S}`); await d.locator("input[name=telefono]").fill("3109998877"); }
  await Promise.all([v.waitForURL(/\/inicio/, { timeout: 30000 }), d.getByRole("button", { name: datos ? "Entrar a mi demo ahora" : "Entrar sin dejar mis datos" }).click()]);
};
await entrarDemo(true);
ok(await v.getByRole("region", { name: "Estás en la demo" }).getByRole("link", { name: /Probar gratis con mi droguería/ }).isVisible(), "la barra de la demo lleva a la prueba gratis");
await ctx2.clearCookies();
await entrarDemo(false);
let aviso = null;
for (let i = 0; i < 30 && !aviso; i++) { aviso = await q1(`select datos from correos where plantilla = 'aviso_interno' and datos ->> 'evento' = 'demo_vuelve' and datos ->> 'drogueria' = $1`, [`Droguería Vuelve ${S}`]); if (!aviso) await v.waitForTimeout(500); }
ok(!!aviso && aviso.datos.telefono === "3109998877" && Number(aviso.datos.visitas) === 2, "al volver, la gerencia recibe el aviso con su celular y sus visitas", JSON.stringify(aviso?.datos ?? null));
await ctx2.clearCookies();
await entrarDemo(false);
await v.waitForTimeout(1500);
const n = (await pool.query(`select count(*)::int n from correos where plantilla = 'aviso_interno' and datos ->> 'evento' = 'demo_vuelve' and datos ->> 'drogueria' = $1`, [`Droguería Vuelve ${S}`])).rows[0].n;
ok(n === 1, "un solo aviso por persona y día", String(n));
await ctx2.close();

// ── Portada y precios: la prueba en lugar del Plan Socio, y «Cámbiate sin dejar de facturar»
for (const ruta of ["/", "/precios"]) {
  await p.goto(B + ruta);
  const t = await p.locator("main").innerText();
  ok(/Cámbiate sin dejar de facturar/.test(t) && !/Plan Socio|Socio Farmagen/i.test(t), `${ruta}: sección Cámbiate nueva y sin Plan Socio`);
  ok(await p.locator('a[href^="/prueba"]').count() > 0, `${ruta}: enlaza a la prueba gratis`);
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(ancho <= 1, `${ruta}: sin scroll horizontal en el celular`, `${ancho}px`);
}
await p.goto(B + "/prueba");
ok(await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 1, "/prueba: sin scroll horizontal en el celular");
ok(errs.length === 0, "sin errores de JavaScript", errs.join(" | "));
await b.close(); mock.close(); await pool.end();
console.log(`\n${fallos} fallos`);
process.exit(fallos ? 1 : 0);
