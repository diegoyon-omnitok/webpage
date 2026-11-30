import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import type { ComponentType } from "react";
import LatamHomePage from "@/components/pages/LatamHomePage";
import ContactoPage from "@/app/contacto/page";
import SuscripcionPage from "@/app/suscripcion/page";
import ContentPage from "@/app/plataforma/content/page";
import ConnectPage from "@/app/plataforma/connect/page";
import DigitalShelfAnalyticsPage from "@/app/plataforma/digital-shelf-analytics/page";
import NosotrosPage from "@/app/nosotros/page";
import LatamRecursosPage from "@/components/pages/LatamRecursosPage";
import LatamSummitPage from "@/components/pages/LatamSummitPage";
import LatamResourceLandingPage from "@/components/pages/LatamResourceLandingPage";
import { getResourceBySlug, resourcePath } from "@/data/resources";
import LatamPrivacyPolicyPage from "@/components/pages/LatamPrivacyPolicyPage";
import LatamTermsOfUsePage from "@/components/pages/LatamTermsOfUsePage";
import LatamServiceTermsPage from "@/components/pages/LatamServiceTermsPage";
import MundialPage, {
  metadata as mundialMetadata,
} from "@/app/recursos/blog/mundial-2026-ecommerce-contenido-producto/page";
import CyberdayPage, {
  metadata as cyberdayMetadata,
} from "@/app/recursos/blog/cyberday-ventas-online-ecommerce/page";
import CrossSellingPage, {
  metadata as crossSellingMetadata,
} from "@/app/recursos/blog/cross-selling-up-selling-ecommerce/page";
import ContenidoEnriquecidoPage, {
  metadata as contenidoEnriquecidoMetadata,
} from "@/app/recursos/blog/contenido-enriquecido-tecnologia-ecommerce/page";
import {
  buildMetadata,
  canonicalRoutes,
  marketAlternates,
  OG_DEFAULT_IMAGE,
  type MarketKey,
} from "@/lib/markets";

type PageDefinition = {
  component: ComponentType;
  sourceMetadata?: Metadata;
  manualTitle?: string;
  manualDescription?: string;
  keywords?: string[];
  alternates?: Partial<Record<MarketKey, string>>;
  /** Para páginas no listadas: se accede solo por URL directa, sin indexar. */
  robots?: { index: boolean; follow: boolean };
};

const latamPages: Record<string, PageDefinition> = {
  "": {
    component: LatamHomePage,
    manualTitle: "Omnitok | Ejecución Digital en Retailers",
    manualDescription:
      "Mejora la ejecución digital de tu marca en retailers y marketplaces: monitorea tu presencia, optimiza páginas de producto y centraliza contenido.",
    keywords: [
      "ejecución digital para marcas",
      "digital shelf para retailers y marketplaces",
      "digital shelf analytics",
      "contenido de producto para retailers",
      "gestión de contenido de producto",
      "mejorar conversión en páginas de producto",
      "ejecución digital en ecommerce",
      "marcas en retailers y marketplaces",
    ],
    alternates: marketAlternates.home,
  },
  "contenido-enriquecido": {
    component: ContentPage,
    manualTitle: "Contenido Enriquecido para Ecommerce | Omnitok",
    manualDescription:
      "Crea y distribuye contenido enriquecido para tus páginas de producto. Mejora fichas, destaca beneficios y aumenta conversión en retailers y marketplaces.",
    keywords: [
      "contenido enriquecido para ecommerce",
      "contenido enriquecido para retailers",
      "fichas de producto enriquecidas",
      "mejorar fichas de producto",
      "contenido para páginas de producto",
      "optimización de fichas de producto",
      "rich content para ecommerce",
      "contenido enriquecido en PDP",
    ],
    alternates: marketAlternates.content,
  },
  "gestion-de-contenido-de-producto": {
    component: ConnectPage,
    manualTitle: "Software PIM: Gestión de Contenido de Producto | Omnitok",
    manualDescription:
      "Software PIM para ecommerce y retail: centraliza tu información de producto, adapta formatos por canal y distribuye fichas a retailers y marketplaces.",
    keywords: [
      "gestión de contenido de producto",
      "software PIM",
      "PIM para ecommerce",
      "PIM para retail",
      "centralización de información de producto",
      "distribución de contenido de producto",
      "sindicación de contenido de producto",
      "automatización de carga de productos",
      "publicación de productos en retailers",
      "gestión de fichas de producto",
      "catálogo de productos centralizado",
      "actualización de contenido en múltiples canales",
    ],
    alternates: marketAlternates.connect,
  },
  "digital-shelf-analytics": {
    component: DigitalShelfAnalyticsPage,
    manualTitle: "Digital Shelf Analytics y Monitoreo de Precios | Omnitok",
    manualDescription:
      "Monitorea precios propios y de la competencia, stock y contenido en cada retailer y marketplace. Analiza y prioriza acciones con un agente de IA.",
    keywords: [
      "monitoreo de precios",
      "software de monitoreo de precios",
      "monitoreo de precios de la competencia",
      "monitoreo de precios, stock y contenido",
      "monitoreo de precios y promociones",
      "monitoreo de productos en marketplaces",
      "digital shelf analytics",
      "visibilidad digital en retailers",
      "share of search ecommerce",
    ],
    alternates: marketAlternates.dsa,
  },
  contacto: {
    component: ContactoPage,
    manualTitle: "Contacto | Habla con Ventas de Omnitok",
    manualDescription:
      "Habla con el equipo de Omnitok y mejora la ejecución digital de tu marca en retailers y marketplaces.",
    keywords: [
      "contacto Omnitok",
      "solicitar demo Omnitok",
      "hablar con ventas Omnitok",
      "contacto plataforma digital shelf",
      "agenda una demo Omnitok",
    ],
    alternates: marketAlternates.contact,
  },
  suscripcion: {
    component: SuscripcionPage,
    manualTitle: "Suscríbete al Blog de Omnitok | Newsletter de Ecommerce",
    manualDescription:
      "Suscríbete para recibir contenido actualizado sobre ecommerce, digital shelf y novedades de Omnitok.",
  },
  "politica-de-privacidad": {
    component: LatamPrivacyPolicyPage,
    manualTitle: "Política de Privacidad | Omnitok",
    manualDescription:
      "Conoce cómo Omnitok recopila, usa y protege la información compartida en el sitio. Incluye derechos ARCO, cookies y ciberseguridad.",
    alternates: marketAlternates.privacy,
  },
  "terminos-de-uso": {
    component: LatamTermsOfUsePage,
    manualTitle: "Términos de Uso | Omnitok",
    manualDescription:
      "Condiciones que regulan el acceso y uso del sitio web de Omnitok para usuarios en América Latina.",
    alternates: marketAlternates.terms,
  },
  // Página NO LISTADA: solo accesible por URL directa (sin nav, sin footer,
  // fuera del sitemap y con noindex/nofollow).
  "terminos-y-condiciones": {
    component: LatamServiceTermsPage,
    manualTitle: "Términos y Condiciones del Servicio | Omnitok",
    manualDescription:
      "Términos y Condiciones del Servicio de la plataforma Omnitok en modalidad SaaS.",
    robots: { index: false, follow: false },
  },
  // Página NO LISTADA: landing del Summit, se llega escaneando el QR del stand.
  // Sin nav propia, fuera del sitemap y con noindex/nofollow.
  summit: {
    component: LatamSummitPage,
    manualTitle: "Omnitok en el eCommerce Innovation Summit 2026 | Agenda una reunión",
    manualDescription:
      "Mejora la ejecución digital de tu marca: monitorea cómo se ven tus productos en cada retailer, centraliza su información y activa contenido enriquecido. Agenda una reunión con Diego Yon.",
    robots: { index: false, follow: false },
  },
  nosotros: {
    component: NosotrosPage,
    manualTitle: "Sobre Nosotros | Equipo y Misión de Omnitok",
    manualDescription:
      "Conoce a Omnitok, la plataforma que ayuda a marcas a mejorar su ejecución digital en retailers y marketplaces.",
    alternates: marketAlternates.about,
    keywords: [
      "Omnitok",
      "quiénes somos Omnitok",
      "empresa de digital shelf",
      "plataforma para marcas en retailers",
      "sobre Omnitok",
    ],
  },
  recursos: {
    component: LatamRecursosPage,
    manualTitle: "Recursos de eCommerce, PDP y Digital Shelf | Omnitok",
    manualDescription:
      "Descubre ebooks, guías, estudios y análisis de Omnitok sobre eCommerce, Product Experience, PDP, Digital Shelf y retail digital.",
    keywords: [
      "recursos ecommerce",
      "ebooks ecommerce",
      "guías de digital shelf",
      "estudios de retail digital",
      "recursos de product experience",
      "guía PDP ecommerce",
      "reportes de digital shelf analytics",
    ],
    alternates: marketAlternates.resources,
  },
  "recursos/blog/mundial-2026-ecommerce-contenido-producto": {
    component: MundialPage,
    sourceMetadata: mundialMetadata,
  },
  "recursos/blog/cyberday-ventas-online-ecommerce": {
    component: CyberdayPage,
    sourceMetadata: cyberdayMetadata,
  },
  "recursos/blog/cross-selling-up-selling-ecommerce": {
    component: CrossSellingPage,
    sourceMetadata: crossSellingMetadata,
  },
  "recursos/blog/contenido-enriquecido-tecnologia-ecommerce": {
    component: ContenidoEnriquecidoPage,
    sourceMetadata: contenidoEnriquecidoMetadata,
  },
};

const latamRedirects: Record<string, string> = {
  // Página Assistant eliminada — redirige al home LATAM.
  "asistente-de-compra": canonicalRoutes.latam.home,
  "plataforma/assistant": canonicalRoutes.latam.home,
  "plataforma/content": canonicalRoutes.latam.content,
  "plataforma/connect": canonicalRoutes.latam.connect,
  "plataforma/digital-shelf-analytics": canonicalRoutes.latam.dsa,
  "recursos/blog": canonicalRoutes.latam.blog,
  "recursos/whitepapers": canonicalRoutes.latam.recursos,
  "recursos/webinars": canonicalRoutes.latam.recursos,
  "recursos/webinars/la-experiencia-digital-hoy-define-la-decision-de-compra": canonicalRoutes.latam.recursos,
  // Páginas eliminadas — redirigen a destinos relevantes
  demo: canonicalRoutes.latam.contacto,
  pricing: canonicalRoutes.latam.contacto,
  plataforma: canonicalRoutes.latam.home,
  "nosotros/equipo": canonicalRoutes.latam.nosotros,
  soluciones: canonicalRoutes.latam.home,
  "soluciones/marketplaces": canonicalRoutes.latam.home,
  "soluciones/gestion-catalogo": canonicalRoutes.latam.home,
  "soluciones/optimizacion-pdps": canonicalRoutes.latam.home,
  "soluciones/analytics": canonicalRoutes.latam.dsa,
  industrias: canonicalRoutes.latam.home,
  "industrias/consumer-goods": canonicalRoutes.latam.home,
  "industrias/electronica": canonicalRoutes.latam.home,
  "industrias/belleza": canonicalRoutes.latam.home,
  "industrias/hogar": canonicalRoutes.latam.home,
  "casos-de-exito": canonicalRoutes.latam.home,
};

function resolveTitle(metadata?: Metadata, fallback?: string) {
  if (!metadata?.title) return fallback ?? "Omnitok LATAM";
  if (typeof metadata.title === "string") return metadata.title;
  if ("absolute" in metadata.title && metadata.title.absolute) return metadata.title.absolute;
  if ("default" in metadata.title && metadata.title.default) return metadata.title.default;
  return fallback ?? "Omnitok LATAM";
}

function buildAlternates(entry?: Partial<Record<MarketKey, string>>) {
  if (!entry) return undefined;
  return {
    ...(entry.latam ? { es: entry.latam, "x-default": entry.latam } : {}),
    ...(entry.usa ? { "en-US": entry.usa } : {}),
    ...(entry.brasil ? { "pt-BR": entry.brasil } : {}),
  };
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const key = slug?.join("/") ?? "";

  if (key === "blog") {
    return buildMetadata({
      title: "Blog Omnitok LATAM",
      description: "Alias para el blog LATAM de Omnitok.",
      path: "/es/blog",
      locale: "es",
      robots: { index: false, follow: true },
    });
  }

  // Landings de la biblioteca de recursos: /es/recursos/<slug>
  const resource = key.startsWith("recursos/")
    ? getResourceBySlug(key.slice("recursos/".length))
    : undefined;

  if (resource) {
    return buildMetadata({
      title: resource.seoTitle,
      description: resource.seoDescription,
      path: resourcePath(resource.slug),
      locale: "es",
      // Imagen propia para redes si el recurso la declara (p. ej. su portada real).
      openGraphImage: resource.ogImage,
    });
  }

  const entry = latamPages[key];
  if (!entry) return {};

  const title = resolveTitle(entry.sourceMetadata, entry.manualTitle);
  const description =
    entry.sourceMetadata?.description ?? entry.manualDescription ?? "Omnitok LATAM";
  const alternates = buildAlternates(entry.alternates);
  const keywords =
    entry.keywords ??
    (Array.isArray(entry.sourceMetadata?.keywords)
      ? entry.sourceMetadata.keywords.filter((keyword): keyword is string => typeof keyword === "string")
      : undefined);
  const ogImages =
    Array.isArray(entry.sourceMetadata?.openGraph?.images) &&
    entry.sourceMetadata.openGraph.images.length > 0
      ? entry.sourceMetadata.openGraph.images[0]
      : undefined;

  return {
    ...entry.sourceMetadata,
    ...buildMetadata({
      title,
      description,
      path: key ? `/es/${key}` : "/es",
      locale: "es",
      alternates,
      keywords,
      robots: entry.robots,
      openGraphImage: typeof ogImages === "string" ? ogImages : undefined,
    }),
    openGraph: {
      ...entry.sourceMetadata?.openGraph,
      title,
      description,
      url: key ? `/es/${key}` : "/es",
      locale: "es_CL",
      images: ogImages ? [ogImages] : [OG_DEFAULT_IMAGE],
    },
    twitter: {
      ...entry.sourceMetadata?.twitter,
      title,
      description,
      images: ogImages ? [ogImages] : [OG_DEFAULT_IMAGE],
    },
  };
}

export default async function LatamCatchAllPage(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await props.params;
  const key = slug?.join("/") ?? "";

  if (latamRedirects[key]) {
    permanentRedirect(latamRedirects[key]);
  }

  // Landings de la biblioteca de recursos: /es/recursos/<slug>
  if (key.startsWith("recursos/")) {
    const resource = getResourceBySlug(key.slice("recursos/".length));
    if (resource) {
      return <LatamResourceLandingPage resource={resource} />;
    }
  }

  const entry = latamPages[key];
  if (!entry) {
    notFound();
  }

  const PageComponent = entry.component;
  return <PageComponent />;
}
