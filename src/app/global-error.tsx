"use client";

/** Último recurso: falla el propio layout. Sin estilos de la app (no cargan), en español y con salida. */
export default function ErrorGlobal({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-CO">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#f6f7f9", color: "#0b1f3a" }}>
        <div role="alert" style={{ maxWidth: 420, padding: 32, textAlign: "center", background: "#fff", borderRadius: 16, border: "1px solid #e3e6ea" }}>
          <h1 style={{ fontSize: 24, margin: "0 0 12px" }}>No pudimos cargar Regenta</h1>
          <p style={{ color: "#5b6573", margin: "0 0 20px" }}>Algo falló al cargarla. Lo que ya tenías guardado sigue intacto: vuelve a intentarlo.</p>
          <button type="button" onClick={() => reset()} style={{ height: 44, padding: "0 20px", borderRadius: 10, border: 0, background: "#0f8a5f", color: "#fff", fontSize: 16, cursor: "pointer" }}>Intentar de nuevo</button>
          {error.digest && <p style={{ fontSize: 12, color: "#5b6573", marginTop: 16 }}>Código para soporte: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
