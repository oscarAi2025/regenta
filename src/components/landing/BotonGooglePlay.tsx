/** Ficha pública de la app de Android de Regenta (publicada el 01/12/2026). */
export const URL_GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=pro.regenta.android";

/** Insignia oficial «Disponible en Google Play» (versión en español del Partner Marketing Hub de Google, sin
 *  modificar). Reglas de marca: alto mínimo 28 px y margen libre de ¼ del alto. Dentro de la app no se ve (data-compra). */
export function BotonGooglePlay({ alto = 52, className = "" }: { alto?: number; className?: string }) {
  return (
    <a href={URL_GOOGLE_PLAY} target="_blank" rel="noopener" data-compra data-google-play-enlace
      className={`inline-block rounded-[10px] transition-transform hover:-translate-y-0.5 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/google-play-es.png" alt="Disponible en Google Play" width={Math.round((alto * 808) / 241)} height={alto} loading="lazy" decoding="async" style={{ height: alto, width: "auto" }} />
    </a>
  );
}
