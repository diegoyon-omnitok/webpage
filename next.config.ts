import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Raíz real del proyecto (evita que Turbopack resuelva módulos desde carpetas padre, p. ej. Desktop) */
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Los PDF de estudios protegidos viven fuera de /public (sin URL pública) y solo los lee
  // la ruta de descarga después de que HubSpot confirma el envío: se incluyen en su función.
  outputFileTracingIncludes: {
    "/api/recursos/descarga": ["./private/recursos/**/*"],
  },
  // Demos antes/después para clientes: public/demos/<cliente-tienda>/index.html se sirve en
  // /demos/<cliente-tienda>. Solo se llega con el enlace (sin menú ni sitemap) y no se indexa.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/demos/:slug", destination: "/demos/:slug/index.html" }],
    };
  },
  async headers() {
    return [
      {
        source: "/demos/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet, noimageindex" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  turbopack: {
    root: projectRoot,
    resolveAlias: {
      tailwindcss: path.join(projectRoot, "node_modules/tailwindcss"),
    },
  },
};

export default nextConfig;
