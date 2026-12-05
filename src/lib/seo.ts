import type { Metadata } from "next";

/** Canonical + hreflang en/vi + x-default → /en for a path like "/skills" ("" for home). */
export function alternatesFor(locale: string, path: string): Metadata["alternates"] {
  return {
    canonical: `/${locale}${path}`,
    languages: { en: `/en${path}`, vi: `/vi${path}`, "x-default": `/en${path}` },
  };
}
