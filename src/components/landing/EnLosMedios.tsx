import Link from "next/link";
import { BotonDemo } from "@/components/landing/BotonDemo";
import { PRENSA, fechaLarga } from "@/content/prensa";

/** Franja de prensa de la portada: notas publicadas por medios sobre Regenta (prueba social justo después del héroe). */
export function EnLosMedios() {
  const paises = [...new Set(PRENSA.map((n) => n.pais))];
  return (
    <section aria-labelledby="medios-titulo" className="bg-white border-b border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <div className="grid lg:grid-cols-[1fr_auto] gap-6 items-end">
          <div>
            <p className="text-sm font-semibold text-teal-700">Regenta en los medios de {paises.join(" y ")}</p>
            <h2 id="medios-titulo" className="mt-2 font-cond text-[40px] sm:text-[60px] leading-[0.95] tracking-[-0.01em]" style={{ fontWeight: 700 }}>Lo que dice de nosotros la prensa</h2>
            <p className="mt-4 text-lg text-ink/75 max-w-[38em]">La prensa ya cuenta cómo Regenta ayuda a las droguerías a facturar ante la DIAN, controlar vencimientos y vender mejor con inteligencia artificial.</p>
          </div>
          <Link href="/en-los-medios" className="hidden lg:inline-flex font-semibold underline underline-offset-4 hover:text-teal-700">Ver todas las notas</Link>
        </div>

        <ul className="mt-10 grid md:grid-cols-3 gap-5">
          {PRENSA.map((n) => (
            <li key={n.url}>
              <a href={n.url} target="_blank" rel="noopener" className="group h-full flex flex-col rounded-2xl border border-ink/15 bg-paper p-6 transition hover:border-ink/40 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-serif text-[26px] leading-none text-ink" style={{ fontWeight: 700 }}>{n.medio}</span>
                  <span className="text-xs font-semibold text-ink/55 shrink-0">{n.pais}</span>
                </span>
                <span className="mt-5 block text-[19px] leading-snug font-semibold text-ink">«{n.titulo}»</span>
                <span className="mt-auto pt-6 flex items-center justify-between gap-3 text-sm">
                  <time dateTime={n.fecha} className="text-ink/60">{fechaLarga(n.fecha)}</time>
                  <span className="font-semibold text-teal-700 group-hover:underline underline-offset-4">Leer la nota<span className="sr-only"> en {n.medio} (se abre en otra pestaña)</span></span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
          <BotonDemo texto="Probar gratis ahora" className="btn-cta h-14 px-8 text-lg" />
          <Link href="/en-los-medios" className="lg:hidden font-semibold underline underline-offset-4">Ver todas las notas</Link>
        </div>
      </div>
    </section>
  );
}
