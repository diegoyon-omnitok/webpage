/**
 * ════════════════════════════════════════════════════════════════════════════
 *  BIBLIOTECA DE RECURSOS · fuente única de verdad
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  Para publicar un recurso nuevo basta con agregar un objeto a `resources`.
 *  No hay que crear páginas, rutas ni componentes: la biblioteca (/es/recursos)
 *  y la landing (/es/recursos/<slug>) se generan solas, y el slug se suma al
 *  sitemap automáticamente.
 *
 *  Checklist para agregar un recurso:
 *    1. Duplicar un bloque existente de más abajo y completar los campos.
 *    2. Subir la portada a `public/recursos/` (o dejar `cover: null` y se usa
 *       la portada generada con el diseño de marca).
 *    3. Crear el formulario en HubSpot (o reutilizar el genérico) y pegar su
 *       `hubspotFormId`. Si se deja vacío, la landing muestra un aviso interno
 *       en lugar de un formulario roto.
 *    4. `ebookIdentifier` es el valor que viaja a HubSpot en el campo oculto
 *       `recurso_descargado`. Por defecto, el mismo string que el slug; los estudios
 *       Black Friday usan el nombre que pidió Marketing ("Black Friday Perú 2026").
 *
 *  NOTA: el contenido marcado como DEMO es de prueba y debe revisarse antes de
 *  difundirlo. No incluir estadísticas, porcentajes ni datos de clientes que no
 *  estén verificados.
 */

export type ResourceType = "ebook" | "guia" | "reporte" | "estudio";

export type ResourceTopic =
  | "ecommerce"
  | "product-experience"
  | "pdp"
  | "digital-shelf"
  | "analytics"
  | "contenido-de-producto"
  | "retail";

export type Resource = {
  /** Última parte de la URL: /es/recursos/<slug> */
  slug: string;
  title: string;
  type: ResourceType;
  /** Temáticas para los filtros. La primera se muestra en la tarjeta. */
  topics: ResourceTopic[];
  /** Bajada corta: se usa en la tarjeta de la biblioteca y en la landing. */
  description: string;
  /** Bullets de la sección "En este recurso aprenderás". */
  learnings: string[];
  /**
   * Resumen del contenido que se muestra en la landing, bajo la cabecera.
   * Es opcional: un recurso puede publicarse solo con `description` y `learnings`.
   */
  summary?: {
    /** Pregunta o gancho que abre el resumen. */
    hook?: string;
    /** Párrafos de contexto y metodología. */
    paragraphs: string[];
    /** Cifras duras del estudio (solo datos verificados). */
    stats?: { value: string; label: string }[];
    /** Título del bloque de hallazgos. */
    findingsTitle?: string;
    /** Hallazgos: etiqueta corta + explicación. */
    findings?: { label: string; text: string }[];
    /** Conclusión principal, destacada al cierre del resumen. */
    takeaway?: string;
    /** Frase que invita a descargar, sobre el botón. */
    downloadInvite?: string;
  };
  /** Ruta dentro de /public. `null` = portada generada con el diseño de marca. */
  cover: string | null;
  coverAlt?: string;
  /**
   * Proporción con la que se muestra la portada en la landing:
   *   "portrait" (por defecto) → 4:5, para portadas tipo tapa de ebook
   *   "wide"                    → 16:9, para banners horizontales
   *   "page"                    → 4:3, para la primera página de un PDF
   * Evita que un banner 1920×1080 se recorte como si fuera una tapa vertical,
   * y que a la portada de un reporte se le corten el titular o las cifras.
   */
  coverAspect?: "portrait" | "wide" | "page";
  /**
   * Ruta del PDF dentro de /public. Si está, el formulario entrega el archivo
   * apenas se envía (además de registrar el lead en HubSpot). Si no está, la
   * pantalla de éxito dice que el recurso llega por correo, y la entrega queda
   * en manos del workflow de HubSpot.
   *
   * Los PDF viven en `public/recursos/pdf/` y esa carpeta está bloqueada en
   * `robots.ts` para que el archivo no se indexe y la gente llegue por la landing.
   */
  file?: string;
  /** Línea corta que va bajo el título en la portada generada. */
  coverSubtitle?: string;
  /** ISO (YYYY-MM-DD). Ordena la biblioteca de más nuevo a más antiguo. */
  date: string;
  /** Destacado: aparece primero y más grande en la biblioteca. */
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
  /**
   * ID del formulario de HubSpot para este recurso.
   * "" (vacío) = todavía no creado; la landing lo indica en pantalla.
   */
  hubspotFormId: string;
  /** Valor enviado a HubSpot en el campo oculto `recurso_descargado`. */
  ebookIdentifier: string;
  /** Slugs de otros recursos para el bloque "Sigue aprendiendo". */
  relatedResources: string[];
  /** CTA comercial del pie de la landing. */
  productCta?: {
    href: string;
    label: string;
  };
  /** Contenido de prueba pendiente de revisión editorial. */
  isDemo?: boolean;

  /* ── Campos opcionales de la landing (si faltan, se usa el diseño por defecto) ── */
  /** Etiqueta única de la cabecera en lugar de tipo + temáticas. */
  eyebrow?: string;
  /** Título de la landing (H1) cuando difiere del título de la tarjeta. */
  landingTitle?: string;
  /** Bajada de la landing cuando difiere de la descripción de la tarjeta. */
  landingDescription?: string;
  /** Dato destacado bajo la portada (solo cifras verificadas, con su período). */
  highlight?: string;
  /** Título del bloque de bullets en lugar de "En este … aprenderás:". */
  learningsTitle?: string;
  /** Línea de alcance bajo los bullets (páginas, fuente, período). */
  scopeNote?: string;
  /** Texto del botón de las tarjetas de la biblioteca (por defecto "Ver recurso"). */
  cardCta?: string;
  /** Imagen para redes de la landing (por defecto la imagen genérica del sitio). */
  ogImage?: string;
  /**
   * Entrega protegida: el PDF NO está en /public y solo se descarga cuando HubSpot
   * confirma el envío (ver `src/lib/gated-resources.ts` y `/api/recursos/descarga`).
   * Exige `hubspotFormId` propio. En móvil el formulario va justo después de la bajada.
   */
  gatedDownload?: GatedDownloadCopy;
};

export type GatedDownloadCopy = {
  formTitle: string;
  submitLabel: string;
  successTitle: string;
  downloadLabel: string;
  /** Nombre real del PDF (al guardarlo o abrirlo). */
  downloadName: string;
  /** true = el botón final abre el PDF en otra pestaña ("Abrir…"); si no, lo descarga. */
  openInNewTab?: boolean;
  fileNote: string;
  corporateEmailMessage: string;
};

export const resourceTypeLabels: Record<ResourceType, string> = {
  ebook: "Ebook",
  guia: "Guía",
  reporte: "Reporte",
  estudio: "Estudio",
};

export const resourceTopicLabels: Record<ResourceTopic, string> = {
  ecommerce: "eCommerce",
  "product-experience": "Product Experience",
  pdp: "PDP",
  "digital-shelf": "Digital Shelf",
  analytics: "Analytics",
  "contenido-de-producto": "Contenido de producto",
  retail: "Retail",
};

export const resourceTypeOrder: ResourceType[] = ["ebook", "guia", "reporte", "estudio"];

export const resourceTopicOrder: ResourceTopic[] = [
  "ecommerce",
  "product-experience",
  "pdp",
  "digital-shelf",
  "analytics",
  "contenido-de-producto",
  "retail",
];

/* ────────────────────────────────────────────────────────────────────────────
   RECURSOS PUBLICADOS
   ──────────────────────────────────────────────────────────────────────────── */

export const resources: Resource[] = [
  // ╭──────────────────────────────────────────────────────────────────────╮
  // │ Black Friday en Perú 2026 · Omnitok Intelligence                      │
  // │ Fuente de cada cifra: el propio ebook (PDF de 11 páginas, corte del   │
  // │ domingo 29-11-2026 a las 14:31) y su verificación independiente:      │
  // │ 2.754 productos comparables; 50,9 % con descuento al menos un día;    │
  // │ 11,2 % de descuento promedio entre los rebajados; 4,3 % de baja       │
  // │ promedio de todos; dispersión 11,5 % (evento) frente a 11,9 % (antes);│
  // │ 2,37 % (106 de 4.470) dejó de verse; 3 tiendas; 10 categorías.        │
  // │ Tiendas, marketplaces y marcas anónimas: no nombrarlas en ningún      │
  // │ texto público (incluidos metadatos y textos alternativos).            │
  // │ PDF cifrado: private/recursos/black-friday-peru-2026.pdf.enc.         │
  // ╰──────────────────────────────────────────────────────────────────────╯
  {
    slug: "black-friday-peru-2026",
    title: "Black Friday en Perú 2026",
    type: "estudio",
    topics: ["retail", "ecommerce", "digital-shelf", "analytics"],
    description:
      "Descubre cuánto bajaron los precios, cuánto variaron entre tiendas y qué productos dejaron de verse durante el Black Friday en Perú.",
    eyebrow: "Estudio Omnitok Intelligence · Perú · 2026",
    landingTitle: "Black Friday en Perú 2026: descuentos, dispersión de precios y disponibilidad",
    landingDescription:
      "Durante el fin de semana de Black Friday, uno de cada dos productos analizados en Perú tuvo descuento. ¿Cuánto bajaron los que entraron en oferta y cuánto cambió el precio promedio al considerar todos los productos? Omnitok siguió la venta directa de tres de las principales tiendas por departamento del país para responderlo.",
    learnings: [],
    scopeNote:
      "El estudio cubre la venta propia del viernes 27 al domingo 29 de noviembre de 2026, hasta la última captura del domingo a las 14:31. El lunes 30 aparece en la curva mensual como referencia posterior.",
    summary: {
      paragraphs: [],
      findingsTitle: "Qué pasó durante el Black Friday en Perú",
      findings: [
        {
          label: "Descuentos",
          text: "El 50,9 % de los 2.754 productos comparables tuvo descuento al menos un día. Entre los que bajaron, el descuento promedio fue de 11,2 %. Al considerar todos los productos, la baja promedio fue de 4,3 %.",
        },
        {
          label: "Dispersión de precios",
          text: "Durante el evento, un mismo producto costó en promedio un 11,5 % más en la tienda más cara que en la más barata. En los días previos, esa diferencia fue de 11,9 %.",
        },
        {
          label: "Disponibilidad",
          text: "El 2,37 % de los productos visibles el jueves previo dejó de aparecer en al menos una de sus tiendas durante el fin de semana.",
        },
      ],
      downloadInvite:
        "Descarga el ebook para ver cómo evolucionaron los precios durante noviembre y comparar los resultados de diez categorías, desde notebooks y smartphones hasta perfumes y cremas.",
    },
    // Portada real: primera página del ebook (carrito sobre el teclado), rasterizada a 1600 px.
    cover: "/recursos/black-friday-peru-2026-portada.jpg",
    coverAlt:
      "Portada del estudio Black Friday en Perú de Omnitok Intelligence, edición 2026: un carrito de compras en miniatura sobre el teclado de un notebook",
    coverAspect: "page",
    // 1200 × 627 con la portada completa: LinkedIn recorta a 1,91:1 y así no corta la portada.
    ogImage: "/recursos/black-friday-peru-2026-compartir.jpg",
    cardCta: "Ver estudio",
    date: "2026-12-01",
    featured: false,
    seoTitle: "Black Friday en Perú 2026: estudio de precios | Omnitok",
    seoDescription:
      "Estudio Omnitok Intelligence: descuentos, dispersión de precios y disponibilidad durante el Black Friday 2026 en Perú, en diez categorías. Descárgalo gratis.",
    // Formulario propio "LATAM | Descarga ebook | Black Friday Perú 2026" (firstname, lastname,
    // email + recurso_descargado oculto; bloquea correos gratuitos).
    hubspotFormId: "d95789b9-d61f-48b9-9430-27af0c9a40f0",
    ebookIdentifier: "Black Friday Perú 2026",
    relatedResources: ["black-friday-chile-2026", "estado-digital-shelf-chile-2026"],
    productCta: {
      href: "/es/digital-shelf-analytics",
      label: "Conoce Omnitok DSA",
    },
    gatedDownload: {
      formTitle: "Descarga el estudio completo",
      submitLabel: "Descargar el ebook",
      successTitle: "Tu ebook está listo",
      downloadLabel: "Abrir el ebook de Perú",
      downloadName: "Estudio Omnitok Black Friday Perú.pdf",
      openInNewTab: true,
      fileNote: "PDF de 11 páginas. Puedes compartirlo con tu equipo.",
      corporateEmailMessage: "Ingresa tu correo corporativo para descargar el estudio",
    },
  },
  // ╭──────────────────────────────────────────────────────────────────────╮
  // │ Black Friday en Chile 2026 · Omnitok Intelligence                     │
  // │ Fuente de cada cifra: el propio ebook (PDF de 11 páginas, corte del   │
  // │ lunes 30-11-2026 a las 11:48). 67,1 % con descuento al menos un día   │
  // │ del evento (27 al 30 de noviembre); 17,5 % de descuento promedio      │
  // │ entre esos productos; 10 categorías; venta propia (1P) de grandes     │
  // │ tiendas por departamento. Tiendas y marcas anónimas: no nombrarlas.   │
  // │ PDF cifrado: private/recursos/black-friday-chile-2026.pdf.enc (clave │
  // │ GATED_FILES_KEY en Vercel; ver src/lib/gated-resources.ts).           │
  // ╰──────────────────────────────────────────────────────────────────────╯
  {
    slug: "black-friday-chile-2026",
    title: "Black Friday en Chile 2026",
    type: "estudio",
    topics: ["retail", "ecommerce", "digital-shelf", "analytics"],
    description:
      "Descubre cómo cambiaron los descuentos, los precios y la disponibilidad en diez categorías durante el evento.",
    eyebrow: "Estudio Omnitok Intelligence · Chile · 2026",
    landingTitle: "Black Friday en Chile 2026: descuentos, dispersión de precios y disponibilidad",
    landingDescription:
      "¿Qué tan competitiva fue una oferta durante el Black Friday? Seguimos diez categorías en las principales tiendas por departamento de Chile para ver cuánto descontaron los productos, cuánto varió el precio de un mismo producto entre tiendas y qué productos dejaron de estar visibles durante el evento.",
    highlight:
      "El 67,1 % de los productos analizados tuvo descuento al menos un día del evento (27 al 30 de noviembre). Entre esos productos, el descuento promedio fue de 17,5 %.",
    learningsTitle: "Qué encontrarás en el ebook",
    learnings: [
      "La evolución diaria de los precios durante noviembre y las diferencias de descuento por categoría.",
      "Cuánto más costaba el mismo producto en la tienda más cara frente a la más barata, antes y durante el evento.",
      "Qué proporción de los productos publicados antes del Black Friday dejó de verse en al menos una tienda.",
      "Cinco recomendaciones para marcas sobre descuentos, dispersión, competencia, disponibilidad y visibilidad en búsquedas.",
    ],
    scopeNote:
      "PDF de 11 páginas · Venta directa de las tiendas · Datos del 1 al 30 de noviembre de 2026, con corte el lunes 30 a las 11:48.",
    // Portada real: primera página del ebook, rasterizada a 1600 px desde su fuente.
    cover: "/recursos/black-friday-chile-2026-portada.jpg",
    coverAlt:
      "Portada del estudio Black Friday en Chile de Omnitok Intelligence, edición 2026: un equipo revisa reportes impresos y gráficos en una mesa de trabajo",
    coverAspect: "page",
    ogImage: "/recursos/black-friday-chile-2026-portada.jpg",
    cardCta: "Ver estudio",
    date: "2026-11-30",
    featured: false,
    seoTitle: "Black Friday en Chile 2026: estudio de precios | Omnitok",
    seoDescription:
      "Estudio Omnitok Intelligence: descuentos, dispersión de precios y disponibilidad en diez categorías durante el Black Friday 2026 en Chile. Descárgalo gratis.",
    // Formulario propio "LATAM | Descarga ebook | Black Friday Chile 2026" (firstname,
    // lastname, email + recurso_descargado oculto; bloquea correos gratuitos).
    hubspotFormId: "a1c218ce-11e9-4cb7-94dd-0be5e37b9362",
    ebookIdentifier: "Black Friday Chile 2026",
    relatedResources: ["black-friday-peru-2026", "estado-digital-shelf-chile-2026"],
    productCta: {
      href: "/es/digital-shelf-analytics",
      label: "Conoce Omnitok DSA",
    },
    gatedDownload: {
      formTitle: "Descarga el estudio completo",
      submitLabel: "Descargar el ebook",
      successTitle: "Gracias. Tu ebook está listo",
      downloadLabel: "Descargar PDF",
      downloadName: "Estudio Omnitok Black Friday.pdf",
      fileNote: "PDF de 11 páginas. Puedes compartirlo con tu equipo.",
      corporateEmailMessage: "Ingresa tu correo corporativo para descargar el estudio",
    },
  },
  // ╭──────────────────────────────────────────────────────────────────────╮
  // │ Estado del Digital Shelf en Chile 2026                                │
  // │ Cifras entregadas por el equipo de Omnitok (no modificar sin validar):│
  // │ 7.588 productos homologados · 807.057 observaciones · 63% · 41,7% ·   │
  // │ 6 días · ~70/100. El PDF final aún no existe: la entrega se configura │
  // │ en el workflow de HubSpot.                                            │
  // ╰──────────────────────────────────────────────────────────────────────╯
  {
    slug: "estado-digital-shelf-chile-2026",
    title: "Estado del Digital Shelf en Chile 2026",
    type: "estudio",
    topics: ["digital-shelf", "analytics", "retail", "ecommerce"],
    description:
      "Un mes de monitoreo diario en grandes retailers de Chile para entender qué encuentra realmente un shopper cuando busca un producto.",
    learnings: [
      "Cuánto varía el precio de un mismo producto entre retailers.",
      "Con qué frecuencia un SKU desaparece y cuánto tarda en volver.",
      "Cómo se concentra la visibilidad en la primera página de búsqueda.",
      "Qué tan distinta puede ser la calidad de una PDP según el canal.",
      "Por qué la ejecución se gestiona SKU por SKU y retailer por retailer.",
    ],
    // Portada real del reporte: primera página del PDF, rasterizada a 1600px.
    // El sufijo -v2 evita que las cachés sigan sirviendo la portada anterior.
    cover: "/recursos/estado-digital-shelf-chile-2026-portada-v2.jpg",
    coverAlt:
      "Portada del estudio Estado del Digital Shelf en Chile 2026: un equipo de trabajo analiza reportes impresos y gráficos en una mesa de reunión, con el título del estudio y el logo de Omnitok",
    coverAspect: "page",
    file: "/recursos/pdf/estado-digital-shelf-chile-2026.pdf",
    // La pregunta gancho vive en el resumen, no aquí: así no se repite.
    coverSubtitle: "Ejecución digital en grandes retailers de Chile · Edición 2026",
    date: "2026-08-12",
    featured: true,
    seoTitle: "Estudio: Estado del Digital Shelf en Chile 2026 | Omnitok",
    seoDescription:
      "Estudio de Omnitok sobre la ejecución digital en retailers de Chile: precio, disponibilidad, posicionamiento y calidad de las páginas de producto. Descárgalo gratis.",
    hubspotFormId: "", // usa el formulario genérico de recursos
    ebookIdentifier: "estado-digital-shelf-chile-2026",
    relatedResources: [],
    productCta: {
      href: "/es/digital-shelf-analytics",
      label: "Conoce Omnitok DSA",
    },
    summary: {
      hook: "¿Qué encuentra realmente un shopper cuando busca tu producto en un retailer?",
      paragraphs: [
        "Una marca puede definir su estrategia de precios, contenido, disponibilidad y posicionamiento. Pero cuando sus productos llegan a retailers y marketplaces, la ejecución final puede ser muy distinta entre un canal y otro.",
        "Para entender qué está ocurriendo realmente, en Omnitok analizamos durante un mes la ejecución de miles de productos en grandes retailers de Chile. Observamos diariamente precios y disponibilidad, registramos posiciones de búsqueda y auditamos manualmente páginas de producto.",
        "Más de 7.500 productos y 800 mil observaciones después, encontramos diferencias importantes entre lo que una marca planifica y lo que finalmente encuentra el consumidor.",
      ],
      stats: [
        { value: "7.588", label: "productos homologados" },
        { value: "807.057", label: "observaciones de precio y presencia" },
        { value: "1 mes", label: "de monitoreo diario" },
      ],
      findingsTitle: "Cuatro hallazgos del estudio",
      findings: [
        {
          label: "Precio",
          text: "El 63% de los productos comparables presentó diferencias superiores al 10% entre retailers.",
        },
        {
          label: "Disponibilidad",
          text: "41,7% de los SKUs tuvo al menos una ausencia de dos días o más durante el período analizado, y el tiempo típico para volver a estar visible fue de seis días.",
        },
        {
          label: "Posicionamiento",
          text: "La primera página puede ofrecer muchas marcas, pero una parte mucho menor concentra la mayor parte de la visibilidad. Además, quién lidera cambia significativamente entre retailers.",
        },
        {
          label: "Página de producto",
          text: "La PDP promedio obtiene alrededor de 70 puntos sobre 100. Y para un mismo SKU, la calidad puede cambiar considerablemente dependiendo del retailer donde el shopper lo encuentre.",
        },
      ],
      takeaway:
        "La ejecución digital no se gestiona solamente a nivel de marca. Se gestiona SKU por SKU y retailer por retailer.",
      downloadInvite:
        "Descarga el estudio completo y conoce qué está ocurriendo con el Digital Shelf en Chile.",
    },
  },
];

/* ────────────────────────────────────────────────────────────────────────────
   HELPERS
   ──────────────────────────────────────────────────────────────────────────── */

/** Recursos ordenados: destacado primero, luego por fecha descendente. */
export function getAllResources(): Resource[] {
  return [...resources].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return b.date.localeCompare(a.date);
  });
}

export function getResourceBySlug(slug: string): Resource | undefined {
  return resources.find((resource) => resource.slug === slug);
}

export function isResourceSlug(slug: string): boolean {
  return resources.some((resource) => resource.slug === slug);
}

/**
 * Recursos relacionados. Usa los `relatedResources` declarados y, si faltan,
 * completa con los que comparten temática (y luego con los más recientes).
 */
export function getRelatedResources(resource: Resource, limit = 3): Resource[] {
  const picked: Resource[] = [];
  const push = (candidate?: Resource) => {
    if (!candidate) return;
    if (candidate.slug === resource.slug) return;
    if (picked.some((item) => item.slug === candidate.slug)) return;
    if (picked.length >= limit) return;
    picked.push(candidate);
  };

  resource.relatedResources.forEach((slug) => push(getResourceBySlug(slug)));

  if (picked.length < limit) {
    getAllResources()
      .filter((candidate) => candidate.topics.some((topic) => resource.topics.includes(topic)))
      .forEach(push);
  }

  if (picked.length < limit) {
    getAllResources().forEach(push);
  }

  return picked;
}

export function resourcePath(slug: string): string {
  return `/es/recursos/${slug}`;
}

/**
 * Artículo + sustantivo del tipo de recurso, para que los textos digan
 * "el ebook" / "la guía" / "el reporte" en lugar de un genérico "el recurso".
 */
export function resourceNoun(type: ResourceType): string {
  switch (type) {
    case "guia":
      return "la guía";
    case "reporte":
      return "el reporte";
    case "estudio":
      return "el estudio";
    default:
      return "el ebook";
  }
}

/** Solo el sustantivo, sin artículo: "ebook", "guía", "reporte", "estudio". */
export function resourceNounBare(type: ResourceType): string {
  return resourceNoun(type).replace(/^(el|la)\s+/, "");
}

/** "En este ebook aprenderás" / "En esta guía aprenderás" */
export function resourceLearnHeading(type: ResourceType): string {
  const noun = resourceNoun(type);
  return noun.startsWith("la ")
    ? `En esta ${resourceNounBare(type)} aprenderás:`
    : `En este ${resourceNounBare(type)} aprenderás:`;
}
