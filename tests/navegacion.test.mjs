// El enrutador de Next.js 15 a veces recibe la respuesta del servidor y no cambia la pantalla (ver tasks/lessons.md,
// 06/11, 10/11 y 13/12/2026). Por eso las navegaciones desde código van por useIr() (GuardiaNavegacion) y los refrescos
// por useRefrescar(): las dos vigilan que la pantalla de verdad cambie. Esta prueba impide volver a router.push,
// router.replace o router.refresh() directos, que dejaban al cliente en «Registrando…» con la entrega ya guardada.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PERMITIDOS = new Set(["src/components/GuardiaNavegacion.tsx", "src/lib/refrescar.ts"]);

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? archivos(p) : /\.(tsx?|jsx?)$/.test(n) ? [p] : [];
  });
}

test("ninguna pantalla navega ni refresca con el enrutador sin vigilar", () => {
  const malos = [];
  for (const f of archivos("src")) {
    if (PERMITIDOS.has(f.replaceAll("\\", "/"))) continue;
    const texto = readFileSync(f, "utf8");
    const sinComentarios = texto.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).split("\n");
    texto.split("\n").forEach((l, i) => {
      const codigo = sinComentarios[i].replace(/(^|[^:])\/\/.*$/, "$1");
      if (/\brouter\s*\.\s*(push|replace|refresh)\s*\(/.test(codigo)) malos.push(`${f}:${i + 1}: ${l.trim()}`);
    });
  }
  assert.deepEqual(malos, [], "usar useIr() (GuardiaNavegacion) para navegar y useRefrescar() para refrescar");
});
