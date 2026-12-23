import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/**
 * Query params of filtered, searched and paged lists. Several models can be picked at once, so
 * these addresses have no end: on 2026-12-22 GoogleOther requested /search about 20 times a second
 * and used up the month's free CPU on Vercel. The prompts themselves are in the sitemap. `q` is
 * left out: it belongs to /search, and /_next/image uses the same name.
 */
const LIST_PARAMS = ["model", "kind", "tab", "lang", "type", "sort", "cursor"];

export default function robots(): MetadataRoute.Robots {
  const base = env().NEXT_PUBLIC_SITE_URL;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/*/me",
        "/*/sign-in",
        "/*/search",
        ...LIST_PARAMS.flatMap((p) => [`/*?${p}=`, `/*?*&${p}=`]),
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
