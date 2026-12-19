import Link from "next/link";

type Capitulo = { t: number; titulo: string; enlaces: [string, string][] };
type Video = { id: string; titulo: string; descripcion: string; fecha: string; duracion?: number; capitulos?: readonly Capitulo[] };

/** Vídeo de YouTube de Regenta, incrustado sin cookies hasta que se reproduce, con su VideoObject para Google. */
export const VIDEOS_REGENTA = {
  general: {
    id: "NGj2h3f_-OA",
    titulo: "Software para droguerías en Colombia 2027: POS, factura electrónica DIAN e inventario",
    descripcion: "Regenta, software para droguerías y farmacias en Colombia: caja POS, factura electrónica y POS electrónico DIAN, inventario por lote y vencimiento, alertas INVIMA y asistente con IA.",
    fecha: "2026-12-18T07:25:00+01:00",
  },
  facturacion: {
    id: "4F-royYHD9Y",
    titulo: "Software para Droguerías en Colombia: POS + Factura Electrónica DIAN con IA | Regenta",
    descripcion: "Caja POS y factura electrónica DIAN para droguerías con Regenta: POS electrónico, certificado digital y habilitación incluidos, inventario por lote y asistente con IA.",
    fecha: "2026-12-18T07:27:00+01:00",
  },
  pos: {
    id: "JPv8v0aBTXI",
    titulo: "Software POS para Droguerías y Farmacias en Colombia con IA | Regenta",
    descripcion: "Caja POS para droguerías y farmacias en Colombia: venta por código de barras, por caja o por unidad, POS electrónico DIAN, inventario por lote y asistente con IA.",
    fecha: "2026-12-18T08:07:00+01:00",
  },
  alertas: {
    id: "wSZPTbiu3xA",
    titulo: "Software para droguerías en Colombia con IA y alertas INVIMA | Regenta",
    descripcion: "En un minuto, consulta una alerta del INVIMA con Regenta IA y compara el lote del aviso con las unidades que tienes en tu droguería. También: vencimientos, pedido sugerido y factura electrónica DIAN.",
    // Hora de publicación en YouTube (18/12 23:08 en California = 19/12 08:08 en España).
    fecha: "2026-12-18T23:08:41-08:00",
    duracion: 61,
    capitulos: [
      { t: 0, titulo: "Del aviso del INVIMA al lote en tu estantería", enlaces: [["/funciones/alertas-invima", "Alertas INVIMA cruzadas con tu inventario"]] },
      { t: 16, titulo: "Regenta IA y control de vencimientos de medicamentos", enlaces: [["/funciones/regenta-ia", "Regenta IA"], ["/funciones/control-de-vencimientos", "Control de vencimientos por lote"]] },
      { t: 30, titulo: "Pedido sugerido y medicamentos de control especial", enlaces: [["/funciones/pedido-sugerido", "Pedido sugerido para droguerías"]] },
      { t: 43, titulo: "Caja, factura electrónica DIAN y demo gratis", enlaces: [["/funciones/caja-pos", "Caja POS"], ["/software/facturacion-electronica-droguerias", "Facturación electrónica para droguerías"]] },
    ],
  },
} satisfies Record<string, Video>;

/** Páginas de funciones que llevan vídeo (las de software lo llevan todas). */
export const conVideo = (p: { grupo: string; ruta: string }) => p.grupo === "software" || ["caja-pos", "facturacion-electronica", "alertas-invima", "control-de-vencimientos", "regenta-ia", "pedido-sugerido"].includes(p.ruta);

/** Qué vídeo va en cada página (el resto lleva el general). */
export const videoDePagina = (ruta: string): Video =>
  /inventario-farmacia|alertas-invima|alertas-sanitarias|vencimiento|vencidos|regenta-ia|pedido-sugerido|semaforizacion|registro-sanitario-invima/.test(ruta) ? VIDEOS_REGENTA.alertas
  : /pos-drogueria|farmacias|caja-pos/.test(ruta) ? VIDEOS_REGENTA.pos
  : /facturacion/.test(ruta) ? VIDEOS_REGENTA.facturacion
  : VIDEOS_REGENTA.general;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const iso = (s: number) => `PT${Math.floor(s / 60) ? `${Math.floor(s / 60)}M` : ""}${s % 60 ? `${s % 60}S` : ""}`;

/** VideoObject completo (con momentos clave si hay capítulos). */
export function videoLd(v: Video) {
  const watch = `https://www.youtube.com/watch?v=${v.id}`;
  return {
    "@context": "https://schema.org", "@type": "VideoObject", name: v.titulo, description: v.descripcion, uploadDate: v.fecha,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`],
    embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}`, contentUrl: watch, url: watch, inLanguage: "es-CO",
    ...(v.duracion ? { duration: iso(v.duracion) } : {}),
    publisher: { "@type": "Organization", name: "Regenta", url: "https://regenta.pro" },
    ...(v.capitulos ? { hasPart: v.capitulos.map((c, i, a) => ({ "@type": "Clip", name: c.titulo, startOffset: c.t, endOffset: a[i + 1]?.t ?? v.duracion, url: `${watch}&t=${c.t}s` })) } : {}),
  };
}

export function VideoRegenta({ titulo = "Mira Regenta en tu droguería", video = VIDEOS_REGENTA.general }: { titulo?: string; video?: Video }) {
  const v = video;
  const embed = `https://www.youtube-nocookie.com/embed/${v.id}`;
  const alertas = v.id === VIDEOS_REGENTA.alertas.id;
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14" aria-label={titulo}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoLd(v)) }} />
      <h2 className="font-cond text-[32px] sm:text-[40px] leading-tight" style={{ fontWeight: 700 }}>{alertas ? "¿Tienes en tu droguería el lote de la alerta del INVIMA?" : titulo}</h2>
      {alertas && <p className="mt-3">Dos cajas pueden tener el mismo nombre y distinto lote. Mira cómo Regenta IA cruza el aviso con tu inventario para identificar qué unidades revisar.</p>}
      <div className="mt-5 relative w-full aspect-video rounded-2xl overflow-hidden border border-line bg-black">
        <iframe src={embed} title={v.titulo} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="absolute inset-0 w-full h-full border-0" />
      </div>
      {v.capitulos && (
        <ol className="mt-5 grid gap-2 text-[16px]" aria-label="Capítulos del vídeo">
          {v.capitulos.map((c) => (
            <li key={c.t} className="flex flex-wrap gap-x-2">
              <a href={`https://www.youtube.com/watch?v=${v.id}&t=${c.t}s`} target="_blank" rel="noopener" className="font-semibold tabular-nums text-cruz">{mmss(c.t)}</a>
              <span>{c.titulo}:</span>
              {c.enlaces.map(([href, txt], i) => <span key={href}>{i > 0 && "· "}<Link href={href} className="underline underline-offset-4">{txt}</Link></span>)}
            </li>
          ))}
        </ol>
      )}
      {alertas && (
        <div className="mt-6">
          <h3 className="text-xl font-bold">Del aviso al estante en tres pasos</h3>
          <ol className="list-decimal pl-5 mt-3 space-y-2">
            <li>Pregunta a Regenta IA «¿Tengo algo con alerta del INVIMA?».</li>
            <li>Compara la presentación y el lote del aviso oficial con los datos del sistema y la caja física.</li>
            <li>Revisa las unidades con el director técnico y sigue las indicaciones del aviso oficial.</li>
          </ol>
          <p className="mt-3">La consulta depende de los lotes registrados. Si falta un dato, verifica el producto directamente en el estante.</p>
          <div className="mt-5 flex flex-wrap items-center gap-5">
            <a className="inline-block rounded-xl bg-black text-white px-5 py-3 font-bold" href="/prueba?origen=video-alertas-invima">Probar Regenta gratis 14 días</a>
            <a className="underline" href="/precios">Comparar planes para mi droguería</a>
          </div>
        </div>
      )}
    </section>
  );
}
