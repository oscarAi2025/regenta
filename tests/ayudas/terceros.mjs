// Recursos de terceros que muestran las páginas públicas (sello de ComparaSoftware en el pie). Las pruebas no deben
// depender de la red de fuera: en el entorno de pruebas esos dominios no resuelven y cada página daría «errores de
// consola» que no son de Regenta. Se sirven con una imagen local; lo propio de Regenta sigue revisándose igual.
export const TERCEROS = [/^https:\/\/www\.comparasoftware\.co\/badges\//];

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="60"><rect width="200" height="60" fill="#eee"/></svg>';

export const esTercero = (url) => TERCEROS.some((r) => r.test(url));

/** Intercepta en un contexto (o página) de Playwright las peticiones a terceros conocidos y responde una imagen local. */
export async function aislarTerceros(ctx) {
  for (const r of TERCEROS) await ctx.route(r, (ruta) => ruta.fulfill({ status: 200, contentType: "image/svg+xml", body: SVG }));
  return ctx;
}
