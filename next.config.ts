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

const app = withNextIntl(config);

/**
 * With a key, the build sends its source maps to PostHog, so that errors there name our files and
 * functions (MON-76), and then deletes them: they never reach the site. Without one it makes none.
 * PostHog being down must not stop a deploy.
 */
export default async function nextConfig(phase: string, context: { defaultConfig: NextConfig }) {
  const { POSTHOG_API_KEY: personalApiKey, POSTHOG_PROJECT_ID: projectId } = process.env;
  if (!personalApiKey || !projectId) return app;
  const { withPostHogConfig } = await import("@posthog/nextjs-config");
  return withPostHogConfig(app, {
    personalApiKey,
    projectId,
    host: process.env.POSTHOG_API_HOST || "https://us.posthog.com",
    sourcemaps: { releaseName: "montakun-web", releaseMode: "symbol-set", failOnError: false },
  })(phase, context);
}
