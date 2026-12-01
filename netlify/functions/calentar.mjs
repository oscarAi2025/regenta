// Tarea programada de Netlify (cada 4 minutos): pide /api/calentar para que el servidor de Regenta no se quede frío.
// Sin ella, la primera pantalla tras unos minutos sin uso tardaba 0,5–1 s más (arranque de la función y conexión TLS a la
// base). Solo corre en el despliegue publicado. Variable: REGENTA_URL (la misma de «tareas»).
export default async () => {
  const base = process.env.REGENTA_URL ?? process.env.URL;
  if (!base) return;
  try { const r = await fetch(`${base}/api/calentar`, { headers: { "user-agent": "regenta-calentar" } }); console.log("calentar", r.status, (await r.text()).slice(0, 300)); }
  catch (e) { console.error("calentar", e?.message); }
};

export const config = { schedule: "*/4 * * * *" };
