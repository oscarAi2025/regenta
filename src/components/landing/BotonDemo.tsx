"use client";
import { useEffect, useRef, useState } from "react";
import { enviar } from "@/components/MedirWeb";
import { GARANTIA_DIAS } from "@/lib/oferta";

/**
 * «Probar la demo» (01/12/2026, Oscar: «hazlo agresivo para vender, recoge datos»). El botón abre una pantalla de
 * entrada que pide nombre, droguería y WhatsApp antes de entrar: con eso la gerencia recibe el aviso mientras la persona
 * está dentro y puede llamarla en caliente. Se puede entrar sin datos (enlace discreto) para no perder a quien no
 * quiere darlos. Todo va en un formulario POST al propio sitio (/demo): sin JavaScript sigue funcionando.
 */
export function BotonDemo({ texto = "Probar la demo ahora", className = "btn-primario h-14 px-7 text-lg", rol }: { texto?: React.ReactNode; className?: string; rol?: "cajero" | "bodega" }) {
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => { const d = dialogo.current; if (abierto && d && !d.open) { d.showModal(); d.querySelector<HTMLInputElement>("input[name=nombre]")?.focus(); } }, [abierto]);

  function abrir(e: React.MouseEvent) {
    e.preventDefault();
    try { enviar("demo", `abre · ${boton.current?.textContent ?? "Probar"}`); } catch {}
    setAbierto(true);
  }
  function alEnviar(e: React.FormEvent<HTMLFormElement>) {
    // El nombre de la droguería se queda en el navegador para que dentro de la demo el WhatsApp ya lo lleve escrito.
    try { const f = new FormData(e.currentTarget); const dr = String(f.get("drogueria") ?? "").trim(); if (dr && f.get("telefono")) sessionStorage.setItem("regenta_demo_datos", JSON.stringify({ drogueria: dr, nombre: String(f.get("nombre") ?? "").trim(), telefono: String(f.get("telefono") ?? "").trim() })); } catch {}
    setEnviando(true);
  }
  const campo = "h-12 w-full rounded-xl bg-white text-[#0b1f33] px-3.5 text-[17px] placeholder:text-[#0b1f33]/40 outline-none focus:ring-4 focus:ring-amber-300/60";

  return (
    <>
      {/* Sin JavaScript, el botón envía el formulario y entra directo (como antes). */}
      <form method="post" action="/demo" className="contents">
        {rol && <input type="hidden" name="rol" value={rol} />}
        <button ref={boton} type="submit" onClick={abrir} className={className}>{texto}</button>
      </form>
      {abierto && (
        <dialog ref={dialogo} onClose={() => setAbierto(false)} aria-labelledby="entrada-demo-titulo"
          className="m-auto w-[min(520px,calc(100vw-20px))] max-h-[calc(100dvh-20px)] rounded-3xl p-0 backdrop:bg-[#0b1f33]/75 backdrop:backdrop-blur-sm">
          <div className="fondo-hero text-white p-5 sm:p-8 text-left">
            <p className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 text-emerald-300 px-3 py-1 text-sm font-semibold">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />Tu droguería de prueba está lista
            </p>
            <h2 id="entrada-demo-titulo" className="mt-3 font-cond text-[30px] sm:text-[38px] leading-[1.02]" style={{ fontWeight: 700 }}>
              Entra ya y vende tu primera factura en 30 segundos
            </h2>
            <p className="mt-2 text-white/80 text-[16px] leading-snug">
              Déjanos a quién se la preparamos. Si te gusta, <b className="text-white">te cargamos tus productos gratis</b> y te dejamos facturando ante la DIAN esta misma semana.
            </p>
            <form method="post" action="/demo" onSubmit={alEnviar} className="mt-5 grid gap-2.5" aria-label="Tus datos para entrar a la demo">
              {rol && <input type="hidden" name="rol" value={rol} />}
              <label className="grid gap-1 text-sm text-white/85">Tu nombre
                <input name="nombre" required minLength={2} maxLength={120} autoComplete="name" placeholder="Ej.: Marta Gómez" className={campo} /></label>
              <label className="grid gap-1 text-sm text-white/85">Nombre de tu droguería
                <input name="drogueria" required minLength={2} maxLength={160} autoComplete="organization" placeholder="Ej.: Droguería La Salud" className={campo} /></label>
              <label className="grid gap-1 text-sm text-white/85">Tu WhatsApp
                <input name="telefono" required inputMode="tel" pattern="[0-9 +()\-]{7,20}" autoComplete="tel" placeholder="Ej.: 300 123 4567" className={campo} /></label>
              <input name="web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              <button disabled={enviando} className="mt-1 btn-cta h-14 text-lg w-full">{enviando ? "Entrando…" : "Entrar a mi demo ahora"}</button>
            </form>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-white/80">
              {["Sin tarjeta", "Sin instalar nada", "Certificado y habilitación DIAN incluidos", `Garantía de ${GARANTIA_DIAS} días`].map((t) => (
                <li key={t} className="flex gap-1.5"><span className="text-amber-300 font-bold" aria-hidden="true">✓</span>{t}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-white/55">Usamos tus datos solo para ayudarte con Regenta. <a href="/privacidad" className="underline">Privacidad</a>.</p>
            <form method="post" action="/demo" onSubmit={() => setEnviando(true)} className="mt-3 text-center">
              {rol && <input type="hidden" name="rol" value={rol} />}
              <button className="text-white/55 hover:text-white text-sm underline underline-offset-4">Entrar sin dejar mis datos</button>
            </form>
          </div>
        </dialog>
      )}
    </>
  );
}
