import Link from "next/link";

/** Franja de la prueba gratis: días que quedan, que los documentos salen como PRUEBA (no van a la DIAN) y, para el dueño,
 *  el botón para activar el plan sin perder nada de lo cargado. */
export function AvisoPrueba({ rol, dias, hasta, plan }: { rol: string; dias: number; hasta: string; plan: string }) {
  const dueno = rol === "dueno";
  const urgente = dias <= 3;
  const cuando = dias <= 0 ? "Hoy es el último día" : dias === 1 ? "Mañana es el último día" : `Te quedan ${dias} días`;
  return (
    <p className={`${urgente ? "bg-amber-300" : "bg-teal-50 border-b border-teal-200"} text-[#0b1f33] px-4 sm:px-6 py-2 text-sm flex flex-wrap items-center justify-between gap-2`}>
      <span><b>Prueba gratis · {cuando}</b> (hasta el {hasta}). Las ventas salen marcadas como PRUEBA y no van a la DIAN: sigue facturando con tu programa actual mientras decides.{dueno ? "" : " Avísale al dueño para activar el plan."}</span>
      {dueno && <Link href={`/contratar?plan=${plan === "esencial" ? "esencial" : "pro"}&renovar=1`} data-compra className="btn-cta h-9 px-4 text-sm whitespace-nowrap">Activar mi plan</Link>}
    </p>
  );
}
