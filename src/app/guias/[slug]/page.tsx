import { metaPublica } from "@/lib/seo";
import { BotonDemo } from "@/components/landing/BotonDemo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIAS, guia } from "@/content/guias";
import { CabeceraPublica } from "@/components/landing/Cabecera";
import { Pie } from "@/components/landing/Pie";
import { BarraMovil } from "@/components/landing/BarraMovil";
import { SITIO, wa } from "@/lib/sitio";
import { VideoRegenta, videoDePagina, VIDEOS_REGENTA } from "@/components/landing/VideoRegenta";

export const dynamicParams = false;
export function generateStaticParams() { return GUIAS.map((g) => ({ slug: g.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = guia((await params).slug);
  if (!g) return {};
  const m = metaPublica(`/guias/${g.slug}`, g.titulo, g.descripcion, "article");
  return { ...m, openGraph: { ...(m.openGraph as object), type: "article", modifiedTime: g.actualizada } };
}

/** Página comercial a la que empuja cada guía, con la búsqueda que debe posicionar como texto del enlace. */
const DESTINO: Record<string, [string, string]> = {
  "como-elegir-software-drogueria": ["/", "software para droguerías"],
  "cambiar-software-drogueria": ["/", "software para droguerías"],
  "cuanto-cuesta-software-drogueria": ["/", "software para droguerías"],
  "requisitos-abrir-drogueria-colombia": ["/", "software para droguerías"],
  "como-hacer-pedido-drogueria": ["/", "software para droguerías"],
  "pos-electronico-drogueria-dian": ["/software/pos-drogueria", "POS para droguería"],
  "venta-por-unidad-medicamentos-drogueria": ["/software/pos-drogueria", "POS para droguería"],
  "precio-maximo-medicamentos-drogueria": ["/software/pos-drogueria", "POS para droguería"],
  "facturacion-electronica-sector-salud-rips": ["/software/facturacion-electronica-sector-salud", "software de facturación electrónica para el sector salud"],
  "kardex-drogueria": ["/software/inventario-farmacia", "software de inventario para farmacia"],
  "inventario-por-lotes-drogueria": ["/software/inventario-farmacia", "software de inventario para farmacia"],
  "control-fechas-vencimiento-drogueria": ["/software/inventario-farmacia", "software de inventario para farmacia"],
  "semaforizacion-medicamentos-drogueria": ["/software/inventario-farmacia", "software de inventario para farmacia"],
  "como-reducir-vencidos-drogueria": ["/software/inventario-farmacia", "software de inventario para farmacia"],
  "medicamentos-vencidos-que-hacer-drogueria": ["/software/inventario-farmacia", "software de inventario para farmacia"],
  "alertas-sanitarias-invima-drogueria": ["/software/farmacias", "software para farmacias"],
  "consultar-registro-sanitario-invima": ["/software/farmacias", "software para farmacias"],
  "medicamentos-control-especial-drogueria": ["/software/farmacias", "software para farmacias"],
  "temperatura-humedad-drogueria": ["/software/farmacias", "software para farmacias"],
};

const fecha = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

export default async function PaginaGuia({ params }: { params: Promise<{ slug: string }> }) {
  const g = guia((await params).slug);
  if (!g) notFound();
  const url = `${SITIO}/guias/${g.slug}`;
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: g.h1, description: g.descripcion, inLanguage: "es-CO", datePublished: g.actualizada, dateModified: g.actualizada, mainEntityOfPage: url,
      author: { "@type": "Organization", name: "Equipo de Regenta" }, publisher: { "@type": "Organization", name: "Regenta", legalName: "IA DEV INVESTIMENTS COLOMBIA S.A.S." }, image: `${SITIO}/capturas/og.png` },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Regenta", item: `${SITIO}/` }, { "@type": "ListItem", position: 2, name: "Guías", item: `${SITIO}/guias` }, { "@type": "ListItem", position: 3, name: g.h1, item: url }] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: g.preguntas.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const mitad = Math.ceil(g.bloques.length / 2);
  return (
    <div className="bg-paper text-ink min-h-screen pb-20 sm:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <CabeceraPublica />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-16">
        <nav aria-label="Ruta" className="text-sm text-muted"><Link href="/" className="hover:underline">Regenta</Link> / <Link href="/guias" className="hover:underline">Guías</Link></nav>
        <h1 className="font-cond text-[38px] sm:text-[54px] leading-[1] tracking-[-0.01em] mt-3" style={{ fontWeight: 700 }}>{g.h1}</h1>
        <p className="mt-3 text-sm text-muted">Actualizada el {fecha(g.actualizada)} · Equipo de Regenta</p>
        <p className="mt-6 text-xl leading-relaxed">{g.entradilla}</p>
        {/* Arriba, no solo a mitad de la guía (01/12/2026): la mayoría de quien llega por una guía no baja hasta el final. */}
        <aside className="mt-6 rounded-2xl fondo-hero text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <p className="min-w-0 text-[16px] leading-snug"><b className="font-cond text-[21px] block leading-tight" style={{ fontWeight: 700 }}>¿Tienes droguería? Regenta hace esto por ti.</b>
            <span className="text-white/80">Factura DIAN, vencimientos por lote e INVIMA en un solo programa. Pruébalo gratis, sin tarjeta.</span></p>
          <BotonDemo texto="Probar gratis ahora" className="btn-cta h-12 px-5 shrink-0" />
        </aside>
        {videoDePagina(g.slug) === VIDEOS_REGENTA.alertas && <div className="-mx-4 sm:-mx-6"><VideoRegenta titulo="Míralo en un minuto con Regenta" video={VIDEOS_REGENTA.alertas} /></div>}
        <article className="mt-8 grid gap-8 text-[17px] leading-relaxed">
          {g.bloques.map((b, i) => (
            <section key={b.h2}>
              <h2 className="font-cond text-[28px] leading-tight" style={{ fontWeight: 700 }}>{b.h2}</h2>
              {b.p?.map((t) => <p key={t} className="mt-3">{t}</p>)}
              {b.lista && <ul className="mt-3 grid gap-2 list-disc pl-5">{b.lista.map((t) => <li key={t}>{t}</li>)}</ul>}
              {b.pasos && <ol className="mt-3 grid gap-2 list-decimal pl-5">{b.pasos.map((t) => <li key={t}>{t}</li>)}</ol>}
              {b.nota && <p className="mt-3 rounded-xl bg-aviso-soft text-aviso px-4 py-3 text-[15px]">{b.nota}</p>}
              {i === mitad - 1 && (
                <aside className="mt-8 rounded-2xl fondo-hero text-white p-6">
                  <p className="font-cond text-2xl" style={{ fontWeight: 700 }}>{g.cta.titulo}</p>
                  <p className="mt-2 text-white/80">{g.cta.texto}</p>
                  {DESTINO[g.slug] && <p className="mt-2 text-white/80">Conoce Regenta, el <Link href={DESTINO[g.slug][0]} className="text-white underline underline-offset-4 font-semibold">{DESTINO[g.slug][1]}</Link> hecho por una distribuidora farmacéutica.</p>}
                  <div className="mt-4 flex flex-wrap gap-2"><BotonDemo className="btn-cta" /><a href={wa(`Hola, leí la guía «${g.h1}» y quiero conocer Regenta.`)} className="btn border-2 border-white/30 text-white">Escribir por WhatsApp</a></div>
                </aside>
              )}
            </section>
          ))}
          <section>
            <h2 className="font-cond text-[28px] leading-tight" style={{ fontWeight: 700 }}>Preguntas frecuentes</h2>
            <dl className="mt-3 grid gap-4">{g.preguntas.map(([q, a]) => <div key={q}><dt className="font-semibold">{q}</dt><dd className="mt-1">{a}</dd></div>)}</dl>
          </section>
          <section className="border-t border-line pt-6">
            {g.fuentes.length > 0 && <><h2 className="font-semibold text-lg">Fuentes</h2>
            <ul className="mt-2 grid gap-1.5 text-[15px]">{g.fuentes.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noopener" className="text-cruz underline">{t}</a></li>)}</ul></>}
            <p className="mt-3 text-sm text-muted">Esta guía es informativa y no reemplaza la asesoría de tu contador o de tu secretaría de salud.</p>
          </section>
        </article>
        <section className="mt-12">
          <h2 className="font-cond text-2xl" style={{ fontWeight: 700 }}>Sigue leyendo</h2>
          <ul className="mt-3 grid sm:grid-cols-2 gap-3">
            {g.relacionadas.map((s) => guia(s)!).map((r) => <li key={r.slug}><Link href={`/guias/${r.slug}`} className="tarjeta block p-4 hover:border-ink"><span className="font-semibold">{r.h1}</span><span className="block text-sm text-muted mt-1">{r.descripcion}</span></Link></li>)}
          </ul>
          <h2 className="mt-10 font-cond text-2xl" style={{ fontWeight: 700 }}>Software para tu droguería</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[["/", "Software para droguerías"], ["/software/pos-drogueria", "POS para droguería"], ["/software/facturacion-electronica-droguerias", "Facturación electrónica para droguerías"], ["/software/inventario-farmacia", "Inventario de farmacia por lote"], ["/software/farmacias", "Software para farmacias"], ["/software/distribuidoras-medicamentos", "Software para distribuidoras de medicamentos"], ["/precios", "Precio del software"]].map(([h, t]) => (
              <li key={h}><Link href={h} className="pastilla bg-surface border border-line hover:border-teal-600">{t}</Link></li>
            ))}
          </ul>
        </section>
      </main>
      <Pie />
      <BarraMovil />
    </div>
  );
}
