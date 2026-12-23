import type { NextConfig } from "next";

const cabeceras = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
];

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["sharp"],
  turbopack: { root: import.meta.dirname },
  // Las fotos de los retos llegan por acciones de servidor.
  experimental: { serverActions: { bodySizeLimit: "13mb" } },
  headers: async () => [{ source: "/(.*)", headers: cabeceras }],
};

export default config;
