import type { Metadata } from "next";
import Link from "next/link";
import { CabeceraPublica } from "@/components/landing/Cabecera";
import { Pie } from "@/components/landing/Pie";
import { metaPublica } from "@/lib/seo";
import { PRUEBA_DIAS } from "@/lib/prueba-comun";
import { wa } from "@/lib/sitio";
import { FormPrueba } from "./FormPrueba";

export const metadata: Metadata = metaPublica("/prueba", `Prueba Regenta ${PRUEBA_DIAS} días gratis con tu droguería`,
  `Crea tu droguería en Regenta y úsala ${PRUEBA_DIAS} días gratis, sin tarjeta: catálogo de casi 10.000 productos listo, caja, inventario por lote y vencimientos. Sigues facturando con tu programa actual mientras pruebas.`);

export default async function Prueba({ searchParams }: { searchParams: Promise<{ origen?: string }> }) {
  const origen = String((await searchParams).origen ?? "").replace(/[^\w-]/g, "").slice(0, 60) || null;
  return (
    <div className="bg-paper text-ink min-h-screen">
      <CabeceraPublica />
      <main>
        <section className="fondo-hero text-white relative overflow-hidden">
          <div className="rejilla absolute inset-0" aria-hidden="true" />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12">
            <nav aria-label="Ruta" className="text-sm text-white/60"><Link href="/" className="hover:underline">Regenta</Link> / Prueba gratis</nav>
            <h1 className="mt-3 font-cond text-[42px] sm:text-[60px] leading-[0.95]" style={{ fontWeight: 700 }}>Usa Regenta {PRUEBA_DIAS} días gratis con tu droguería</h1>
            <p className="mt-4 text-lg text-white/75 max-w-2xl">Ya no es la droguería de ejemplo: creas la tuya, cargas tus productos y pruebas la caja con tu equipo. Sin tarjeta y sin dejar tu programa actual.</p>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-white/85">
              {["Sin tarjeta", "Plan Pro completo", "Catálogo de casi 10.000 productos listo", "Si te quedas, no pierdes nada de lo cargado"].map((t) => <li key={t} className="flex gap-2"><span className="text-amber-300 font-bold" aria-hidden="true">✓</span>{t}</li>)}
            </ul>
          </div>
        </section>
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid lg:grid-cols-[1.15fr_.85fr] gap-8 items-start">
          <FormPrueba origen={origen} />
          <aside className="grid gap-4">
            <div className="tarjeta p-6">
              <h2 className="font-cond text-2xl" style={{ fontWeight: 700 }}>Qué pasa al crearla</h2>
              <ol className="mt-4 grid gap-3">
                {["Entras de una vez a tu droguería, con tu correo y tu contraseña.",
                  "Cargas tus productos desde un Excel o los buscas en el catálogo y pones tu precio.",
                  "Pruebas la caja: las ventas salen marcadas como PRUEBA y no van a la DIAN, así sigues facturando con tu programa actual.",
                  `Antes del día ${PRUEBA_DIAS} te avisamos. Si te quedas, activas el plan y sigues con todo; si no, no se cobra nada.`].map((t, i) => (
                  <li key={t} className="flex gap-3"><span className="size-7 shrink-0 rounded-full degradado-marca text-white grid place-items-center font-semibold text-sm">{i + 1}</span><span>{t}</span></li>
                ))}
              </ol>
            </div>
            <div className="rounded-3xl border-2 border-teal-200 bg-teal-50 p-6">
              <p className="font-cond text-2xl leading-tight" style={{ fontWeight: 700 }}>¿Te cargamos los productos?</p>
              <p className="mt-1 text-[15px]">Envíanos tu Excel o el listado de tu programa actual por WhatsApp y lo dejamos cargado contigo durante la prueba.</p>
              <a href={wa("Hola, creé mi prueba de Regenta y quiero ayuda para cargar mis productos.")} className="mt-3 inline-block font-semibold text-teal-700 underline">Escribir por WhatsApp</a>
            </div>
            <p className="text-[15px]">¿Ya tienes cuenta? <Link href="/entrar" className="font-semibold text-teal-700 underline">Entra aquí</Link>. ¿Solo quieres mirar? <Link href="/#demo" className="font-semibold text-teal-700 underline">Abre la droguería de ejemplo</Link>.</p>
          </aside>
        </section>
      </main>
      <Pie />
    </div>
  );
}
