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
  turbopack: {
    root: projectRoot,
    resolveAlias: {
      tailwindcss: path.join(projectRoot, "node_modules/tailwindcss"),
    },
  },
};

export default nextConfig;
