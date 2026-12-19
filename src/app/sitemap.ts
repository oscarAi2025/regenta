import type { MetadataRoute } from "next";
import { GUIAS } from "@/content/guias";
import { PAGINAS } from "@/content/paginas";
import { SITIO } from "@/lib/sitio";
import { videoDePagina, VIDEOS_REGENTA, conVideo } from "@/components/landing/VideoRegenta";

type V = ReturnType<typeof videoDePagina>;
// Vídeos de YouTube incrustados en cada página, para que Google los asocie a esa URL (sitemap de vídeo).
const vid = (v: V) => ({ title: v.titulo, description: v.descripcion, thumbnail_loc: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, player_loc: `https://www.youtube-nocookie.com/embed/${v.id}`, publication_date: v.fecha, ...(v.duracion ? { duration: v.duracion } : {}) });

export default function sitemap(): MetadataRoute.Sitemap {
  // Fecha real del último cambio de contenido de cada página fija (no la del despliegue: Google desconfía de fechas que
  // cambian sin cambios). Al editar una página, actualizar su fecha aquí.
  const CAMBIO: Record<string, string> = { "/": "2026-12-19", "/precios": "2026-11-03", "/en-los-medios": "2026-11-29" };
  const fijo = (ruta: string, priority: number) => ({ url: `${SITIO}${ruta}`, changeFrequency: "monthly" as const, priority, ...(CAMBIO[ruta] ? { lastModified: CAMBIO[ruta] } : {}) });
  return [
    { ...fijo("/", 1), videos: [vid(VIDEOS_REGENTA.alertas)] }, fijo("/precios", 0.9), fijo("/funciones", 0.8), fijo("/por-que-regenta", 0.7), fijo("/en-los-medios", 0.6), fijo("/guias", 0.7), fijo("/contratar", 0.8), fijo("/prueba", 0.8), fijo("/software", 0.9), fijo("/para", 0.6), fijo("/privacidad", 0.2), fijo("/terminos", 0.2), fijo("/eliminar-cuenta", 0.1),
    ...PAGINAS.map((p) => ({ ...fijo(`/${p.grupo}/${p.ruta}`, 0.8), ...(conVideo(p) ? { videos: [vid(videoDePagina(p.ruta))] } : {}) })),
    ...GUIAS.map((g) => ({ url: `${SITIO}/guias/${g.slug}`, lastModified: g.actualizada, changeFrequency: "monthly" as const, priority: 0.6, ...(videoDePagina(g.slug) === VIDEOS_REGENTA.alertas ? { videos: [vid(VIDEOS_REGENTA.alertas)] } : {}) })),
  ];
}
