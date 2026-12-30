import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { POSTHOG_HOST } from "./src/lib/analytics";
import { securityHeaders } from "./src/lib/security-headers";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const r2Host = process.env.R2_PUBLIC_BASE_URL
  ? new URL(process.env.R2_PUBLIC_BASE_URL).hostname
  : null;

const config: NextConfig = {
  reactStrictMode: true,
  // Docker: `.next/standalone` holds server.js + only the files it needs (see Dockerfile).
  output: "standalone",
  // Trace from this repo root, so packages/* (pnpm workspace) and its node_modules are included.
  outputFileTracingRoot: fileURLToPath(new URL(".", import.meta.url)),
  transpilePackages: ["@montakun/core", "@montakun/ui"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: r2Host ? [{ protocol: "https", hostname: r2Host }] : [],
  },
  poweredByHeader: false,
  // No `rewrites()` for /api/*: src/proxy.ts forwards it to BACKEND_URL read at request time, so
  // the same build (or Docker image) works against any backend. Rewrites here would freeze
  // BACKEND_URL at build time.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders({
          dev: process.env.NODE_ENV === "development",
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || undefined,
          analyticsUrl: process.env.NEXT_PUBLIC_POSTHOG_KEY ? POSTHOG_HOST : undefined,
        }),
      },
    ];
  },
};

export default withNextIntl(config);
