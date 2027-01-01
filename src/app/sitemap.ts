import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { backend } from "@/server/backend";

export const dynamic = "force-dynamic";

/**
 * Every public page. Search engines depend on it: robots.ts keeps them out of the lists, and the
 * feed shows only a part at a time.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env().NEXT_PUBLIC_SITE_URL;
  const { prompts, skills, articles } = await backend.addresses();
  const entry = (path: string, lastModified?: string | null): MetadataRoute.Sitemap[number] => ({
    url: `${base}/en${path}`,
    ...(lastModified ? { lastModified } : {}),
    alternates: { languages: { en: `${base}/en${path}`, vi: `${base}/vi${path}` } },
  });
  return [
    entry(""),
    entry("/skills"),
    entry("/blog"),
    entry("/leaderboard"),
    entry("/privacy"),
    entry("/terms"),
    ...prompts.map((p) => entry(`/p/${p.slug}`, p.at)),
    ...skills.map((k) => entry(`/skills/${k.slug}`, k.at)),
    ...articles.map((a) => entry(`/blog/${a.slug}`, a.at)),
  ];
}
