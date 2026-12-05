"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PRUEBA_DIAS } from "@/lib/prueba-comun";

const CAMPOS = ["nombre", "drogueria", "nit", "telefono", "email", "clave"] as const;

/** Prueba gratis: seis campos y entras a tu droguería. Quien dejó sus datos al entrar a la demo no los vuelve a escribir. */
export function FormPrueba({ origen }: { origen: string | null }) {
  const [f, setF] = useState({ nombre: "", drogueria: "", nit: "", telefono: "", email: "", clave: "", acepta: false, correos: true, web: "" });
  const [error, setError] = useState(""), [campoMal, setCampoMal] = useState<string | null>(null), [entrar, setEntrar] = useState(false);
  const [enviando, setEnviando] = useState(false), [ver, setVer] = useState(false);
  useEffect(() => {
    try { const j = JSON.parse(sessionStorage.getItem("regenta_demo_datos") ?? "null"); if (j?.drogueria) setF((x) => ({ ...x, nombre: x.nombre || j.nombre || "", drogueria: x.drogueria || j.drogueria, telefono: x.telefono || j.telefono || "" })); } catch {}
  }, []);
  const marcar = (msg: string, campo?: string | null) => {
    const id = campo && (CAMPOS as readonly string[]).includes(campo) ? `p-${campo}` : null;
    setError(msg); setCampoMal(id);
    if (id) { const el = document.getElementById(id); el?.scrollIntoView({ block: "center", behavior: "smooth" }); el?.focus({ preventScroll: true }); }
  };
  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (!/^[\d.\s-]{6,15}$/.test(f.nit.trim())) return marcar("Escribe el NIT de la droguería (o tu cédula) sin letras", "nit");
    if (!/^[\d\s+()-]{7,20}$/.test(f.telefono.trim())) return marcar("Escribe un celular válido", "telefono");
    if (f.clave.length < 10 || !/[a-zA-Z]/.test(f.clave) || !/\d/.test(f.clave)) return marcar("La contraseña necesita al menos 10 caracteres, con letras y números", "clave");
    setEnviando(true); setError(""); setCampoMal(null); setEntrar(false);
    try {
      const r = await fetch("/api/prueba", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, origen }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setEntrar(!!j.entrar); marcar(j.error ?? "No pudimos crear tu prueba", j.campo); setEnviando(false); return; }
      try { sessionStorage.removeItem("regenta_demo_datos"); } catch {}
      location.href = j.ir ?? "/inicio";
    } catch { setError("Sin conexión con el servidor: revisa internet e intenta de nuevo."); setEnviando(false); }
  }
  const campo = (id: (typeof CAMPOS)[number], etiqueta: React.ReactNode, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className={id === "email" || id === "clave" ? "sm:col-span-2" : ""}>
      <label htmlFor={`p-${id}`} className="etiqueta">{etiqueta}</label>
      <input id={`p-${id}`} name={id} className="campo" required aria-invalid={campoMal === `p-${id}`} aria-describedby={campoMal === `p-${id}` ? "p-error" : undefined}
        value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} {...props} />
    </div>
  );
  return (
    <form onSubmit={crear} className="tarjeta p-5 sm:p-8 grid gap-5" aria-label="Crear mi prueba gratis">
      <div>
        <h2 className="font-cond text-3xl" style={{ fontWeight: 700 }}>Crea tu droguería</h2>
        <p className="text-muted mt-1">Un minuto. Al terminar quedas dentro, listo para cargar tus productos.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {campo("nombre", "Tu nombre", { autoComplete: "name" })}
        {campo("drogueria", "Nombre de la droguería", { autoComplete: "organization" })}
        {campo("nit", <>NIT de la droguería <span className="font-normal text-muted">(o tu cédula)</span></>, { inputMode: "numeric", placeholder: "900123456", className: "campo num" })}
        {campo("telefono", "Celular (WhatsApp)", { inputMode: "tel", autoComplete: "tel", className: "campo num" })}
        {campo("email", "Correo (con él entras)", { type: "email", autoComplete: "email" })}
        <div className="sm:col-span-2">
          <label htmlFor="p-clave" className="etiqueta">Crea tu contraseña</label>
          <div className="relative">
            <input id="p-clave" name="clave" className="campo pr-20" required type={ver ? "text" : "password"} autoComplete="new-password"
              aria-invalid={campoMal === "p-clave"} aria-describedby={campoMal === "p-clave" ? "p-error" : "p-clave-ayuda"} value={f.clave} onChange={(e) => setF({ ...f, clave: e.target.value })} />
            <button type="button" onClick={() => setVer(!ver)} className="absolute right-2 top-1/2 -translate-y-1/2 text-sm font-semibold text-teal-700 px-2 h-9" aria-pressed={ver}>{ver ? "Ocultar" : "Ver"}</button>
          </div>
          <p id="p-clave-ayuda" className="text-xs text-muted mt-1">Mínimo 10 caracteres, con letras y números.</p>
        </div>
        <input type="text" name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={f.web} onChange={(e) => setF({ ...f, web: e.target.value })} />
      </div>
      <div className="grid gap-1">
        <label className="flex items-start gap-3 text-[15px] py-1 cursor-pointer"><input type="checkbox" required className="mt-0.5 size-6 shrink-0 accent-teal-600" checked={f.acepta} onChange={(e) => setF({ ...f, acepta: e.target.checked })} />
          <span>Acepto los <Link href="/terminos" className="underline">términos y condiciones</Link> y autorizo el tratamiento de mis datos según la <Link href="/privacidad" className="underline">política de datos</Link> para crear y atender mi cuenta.</span></label>
        <label className="flex items-start gap-3 text-[15px] py-1 cursor-pointer"><input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-teal-600" checked={f.correos} onChange={(e) => setF({ ...f, correos: e.target.checked })} />
          <span className="text-muted">Quiero recibir consejos y novedades de Regenta por correo (opcional).</span></label>
      </div>
      {error && <p id="p-error" role="alert" className="rounded-lg bg-alerta-soft text-alerta font-semibold px-3 py-2 text-[15px]">{error}{entrar && <> <Link href="/entrar" className="underline">Entrar</Link></>}</p>}
      <button disabled={enviando} className="btn-cta h-14 px-8 text-lg w-full sm:w-auto disabled:opacity-60">{enviando ? "Creando tu droguería…" : `Empezar mis ${PRUEBA_DIAS} días gratis`}</button>
      <p className="text-sm text-muted">Sin tarjeta. No se cobra nada al terminar: si no activas el plan, la cuenta queda en pausa con tus datos guardados.</p>
    </form>
  );
}
