import type { Metadata } from "next";
import { metaPublica } from "@/lib/seo";
import Link from "next/link";
import { CabeceraPublica } from "@/components/landing/Cabecera";
import { Pie } from "@/components/landing/Pie";
import { BarraMovil } from "@/components/landing/BarraMovil";
import { BotonDemo } from "@/components/landing/BotonDemo";
import { CORREO, LINKEDIN, SITIO, TELEFONO, wa } from "@/lib/sitio";
import { PRENSA, fechaLarga } from "@/content/prensa";

export const metadata: Metadata = metaPublica(
  "/en-los-medios",
  "Regenta en los medios: lo que dice la prensa del software para droguerías",
  "Notas de prensa sobre Regenta, el software de facturación electrónica DIAN, inventario por lote y alertas del INVIMA con inteligencia artificial para droguerías de Colombia.",
);

export default function EnLosMedios() {
  const ld = [
    {
      "@context": "https://schema.org", "@type": "CollectionPage", name: "Regenta en los medios", url: `${SITIO}/en-los-medios`, inLanguage: "es-CO",
      about: { "@type": "SoftwareApplication", name: "Regenta", url: SITIO, applicationCategory: "BusinessApplication" },
      mainEntity: {
        "@type": "ItemList", numberOfItems: PRENSA.length,
        itemListElement: PRENSA.map((n, i) => ({
          "@type": "ListItem", position: i + 1,
          item: {
            "@type": "NewsArticle", headline: n.titulo, url: n.url, datePublished: n.fecha, inLanguage: "es-CO",
            publisher: { "@type": "NewsMediaOrganization", name: n.medio, url: new URL(n.url).origin },
            ...(n.autor ? { author: { "@type": "Person", name: n.autor } } : {}),
            ...(n.imagen ? { image: n.imagen } : {}),
            about: { "@type": "SoftwareApplication", name: "Regenta", url: SITIO },
          },
        })),
      },
    },
    {
      "@context": "https://schema.org", "@type": "Organization", name: "Farmagenéricos Colombia", url: SITIO, email: CORREO, telephone: TELEFONO, sameAs: [LINKEDIN],
      subjectOf: PRENSA.map((n) => ({ "@type": "NewsArticle", headline: n.titulo, url: n.url, datePublished: n.fecha })),
    },
  ];

  return (
    <div className="bg-paper text-ink min-h-screen pb-20 sm:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <CabeceraPublica />
      <main>
        <section className="fondo-hero text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-16">
            <h1 className="font-cond text-[46px] sm:text-[72px] leading-[0.92]" style={{ fontWeight: 700 }}>Lo que dicen de nosotros</h1>
            <p className="mt-5 max-w-2xl text-[19px] text-white/85">Medios de comunicación que han contado cómo Regenta ayuda a las droguerías de Colombia a facturar ante la DIAN, controlar vencimientos y atender las alertas del INVIMA.</p>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
          <ol className="grid gap-8">
            {PRENSA.map((n) => (
              <li key={n.url}>
                <article className="grid sm:grid-cols-[220px_1fr] gap-5 rounded-lg border border-ink/15 bg-white p-5 sm:p-6">
                  <div aria-hidden="true" className="hidden sm:flex aspect-[4/3] items-center justify-center rounded bg-ink text-white font-cond text-[30px] leading-none text-center px-3" style={{ fontWeight: 700 }}>{n.medio}</div>
                  <div>
                    <p className="text-sm text-ink/70"><strong className="text-ink">{n.medio}</strong>{n.seccion ? `, sección ${n.seccion}` : ""}. <time dateTime={n.fecha}>{fechaLarga(n.fecha)}</time>{n.autor ? `. Por ${n.autor}` : ""}</p>
                    <h2 className="mt-2 text-[22px] sm:text-[24px] leading-snug font-semibold">
                      <a href={n.url} target="_blank" rel="noopener" className="hover:underline">{n.titulo}</a>
                    </h2>
                    <p className="mt-3 text-[17px] leading-relaxed text-ink/85">{n.resumen}</p>
                    <p className="mt-4"><a href={n.url} target="_blank" rel="noopener" className="font-semibold text-cruz underline underline-offset-4">Leer la nota en {n.medio}</a></p>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-16 grid gap-4 text-[18px] leading-relaxed">
          <h2 className="font-cond text-[34px] leading-none" style={{ fontWeight: 700 }}>¿Es periodista?</h2>
          <p>Si prepara una nota sobre droguerías, facturación electrónica o tecnología en el sector farmacéutico, escríbanos a <a href={`mailto:${CORREO}`} className="underline">{CORREO}</a> o por <a href={wa("Hola, soy periodista y quiero información sobre Regenta.")} className="underline">WhatsApp {TELEFONO}</a>. Le enviamos datos, capturas y una demostración.</p>
          <p>Para conocer el producto: <Link href="/funciones" className="underline">funciones de Regenta</Link>, <Link href="/software/facturacion-electronica-droguerias" className="underline">facturación electrónica para droguerías</Link> y <Link href="/precios" className="underline">tarifas</Link>.</p>
          <div className="mt-2"><BotonDemo /></div>
        </section>
      </main>
      <Pie />
      <BarraMovil />
    </div>
  );
}
