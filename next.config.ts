import type { NextConfig } from "next";

const cabeceras = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Robots-Tag", value: "noindex" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
];

const config: NextConfig = {
  poweredByHeader: false,
  // Queda escrito en la compilación: la web sabe que no puede guardar nada en disco.
  env: { KINUA_NUBE: process.env.KINUA_NUBE ?? "" },
  serverExternalPackages: ["sharp", "pg", "@aws-amplifygen3/db-js", "@aws-sdk/client-s3"],
  // Que el paquete para la nube nunca arrastre la base ni las fotos de esta máquina.
  outputFileTracingExcludes: { "/**": ["./datos/**", "./referencias/**"] },
  turbopack: { root: import.meta.dirname },
  // Las fotos de los retos llegan por acciones de servidor.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  headers: async () => [{ source: "/(.*)", headers: cabeceras }],
};

export default config;
