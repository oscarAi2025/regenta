/** Notas publicadas en medios sobre Regenta. Para añadir una nota nueva, agréguela arriba (la más reciente primero). */
export type Nota = {
  medio: string;
  pais: string;
  url: string;
  titulo: string;
  fecha: string; // AAAA-MM-DD, fecha de publicación del medio
  autor?: string;
  seccion?: string;
  imagen?: string;
  resumen: string; // resumen propio, no copia del texto del medio
};

export const PRENSA: Nota[] = [
  {
    medio: "IPS Noticias",
    pais: "Internacional",
    url: "https://ipsnoticias.net/negocios/un-grupo-espanol-lidera-la-transformacion-digital-del-sector-farmaceutico-en-colombia-con-inteligencia-artificial/",
    titulo: "Un grupo español lidera la transformación digital del sector farmacéutico en Colombia con inteligencia artificial",
    fecha: "2026-12-04",
    seccion: "Negocios",
    resumen: "La nota presenta el modelo del grupo en Colombia: una distribuidora farmacéutica mayorista y Regenta, el software de facturación y gestión con inteligencia artificial para droguerías, con inventario por lote y vencimiento y cruce de alertas del INVIMA.",
  },
  {
    medio: "Noticias de Panamá",
    pais: "Panamá",
    url: "https://noticiasdepanama.net/software-para-droguerias-con-inteligencia-artificial-la-herramienta-colombiana-que-vigila-vencimientos-facturas-y-pedidos/",
    titulo: "Software para droguerías con inteligencia artificial: la herramienta colombiana que vigila vencimientos, facturas y pedidos",
    fecha: "2026-11-29",
    resumen: "El diario panameño presenta Regenta como ejemplo de cómo la inteligencia artificial llega al mostrador de la farmacia independiente en América Latina: caja, facturación electrónica, inventario por lote y un asistente que responde con los datos de cada droguería.",
  },
  {
    medio: "Ciudad Región",
    pais: "Colombia",
    url: "https://ciudadregion.com/salud/medicamentos-vencidos-y-alertas-del-invima-asi-las-controla-un-nuevo-software-para-droguerias",
    titulo: "Medicamentos vencidos y alertas del INVIMA: así las controla un nuevo software para droguerías",
    fecha: "2026-11-28",
    autor: "Jhonny Marín",
    seccion: "Salud",
    imagen: "https://ciudadregion.com/uploads/2026/11/medicamentos.jpg",
    resumen: "El medio explica cómo Regenta vigila el vencimiento de cada lote y cruza las alertas sanitarias del INVIMA con el inventario de la droguería para que nada vencido o retirado llegue al mostrador.",
  },
  {
    medio: "El Pueblo",
    pais: "Colombia",
    url: "https://elpueblo.com.co/software-ia-droguerias-dian/",
    titulo: "Una distribuidora del Tolima crea un software con inteligencia artificial para que las droguerías facturen ante la DIAN",
    fecha: "2026-11-27",
    autor: "Alicia",
    resumen: "La nota cuenta cómo nació Regenta dentro de una distribuidora farmacéutica de Ibagué y cómo combina facturación electrónica ante la DIAN, inventario por lote y Regenta IA, un asistente que responde con los datos de la propia droguería.",
  },
];

export const fechaLarga = (f: string) =>
  new Date(`${f}T12:00:00-05:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });
