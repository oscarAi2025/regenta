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
} as const;

/** Qué vídeo va en cada página de software (el resto lleva el general). */
export const videoDePagina = (ruta: string) => (/pos-drogueria|farmacias|caja-pos/.test(ruta) ? VIDEOS_REGENTA.pos : /facturacion/.test(ruta) ? VIDEOS_REGENTA.facturacion : VIDEOS_REGENTA.general);

export function VideoRegenta({ titulo = "Mira Regenta en tu droguería", video = VIDEOS_REGENTA.general }: { titulo?: string; video?: (typeof VIDEOS_REGENTA)[keyof typeof VIDEOS_REGENTA] }) {
  const v = video;
  const embed = `https://www.youtube-nocookie.com/embed/${v.id}`;
  const ld = { "@context": "https://schema.org", "@type": "VideoObject", name: v.titulo, description: v.descripcion, uploadDate: v.fecha, thumbnailUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, embedUrl: embed, contentUrl: `https://www.youtube.com/watch?v=${v.id}`, inLanguage: "es-CO" };
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14" aria-label={titulo}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <h2 className="font-cond text-[32px] sm:text-[40px] leading-tight" style={{ fontWeight: 700 }}>{titulo}</h2>
      <div className="mt-5 relative w-full aspect-video rounded-2xl overflow-hidden border border-line bg-black">
        <iframe src={embed} title={v.titulo} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="absolute inset-0 w-full h-full border-0" />
      </div>
    </section>
  );
}
