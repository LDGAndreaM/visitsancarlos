import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: { BUILD_DATE: new Date().toISOString() },
  async headers() {
    return [
      {
        source: "/",
        headers: [
          { key: "Link", value: '</llms.txt>; rel="alternate"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"' },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      // El inicio en Markdown para los agentes que lo piden; los navegadores
      // nunca mandan text/markdown, así que siguen recibiendo la página normal.
      beforeFiles: [
        { source: "/", has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }], destination: "/index.md" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      // Renombrado desde /publicidad: esa palabra en la URL hacía que
      // varios bloqueadores de anuncios bloquearan el JS de la página.
      {
        source: "/publicidad",
        destination: "/paquetes",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
