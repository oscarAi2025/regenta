/** Saludos de inicio personalizados por persona (por su correo de acceso), pedidos por el dueño. Quien no está aquí recibe
 *  el saludo normal («Buenos días, …»). 11/11/2026: saludo de Carlos Ñustes pedido por Oscar.
 *  01/12/2026: el correo llega en la sesión (sin otra consulta a la base en cada carga de Inicio). */
const SALUDOS: Record<string, string> = {
  "carlos.nustes@farmagenericoscolombia.com": "KELOKE MI NEGRO LOCO, BREVE PAPI PILAS CON LAS VENTAS",
};

export function saludoPersonal(email: string | undefined): string | null {
  return email ? SALUDOS[email.toLowerCase()] ?? null : null;
}
