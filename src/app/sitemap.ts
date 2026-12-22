import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { backend } from "@/server/backend";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env().NEXT_PUBLIC_SITE_URL;
  const [{ items }, articles] = await Promise.all([
    backend.feed({ limit: 60 }, { anonymous: true }),
    backend.articles({ limit: 60 }, { anonymous: true }).catch(() => ({ items: [] })),
  ]);
  const entry = (path: string, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: `${base}/en${path}`,
    lastModified,
    alternates: { languages: { en: `${base}/en${path}`, vi: `${base}/vi${path}` } },
  });
  return [
    entry(""),
    entry("/blog"),
    entry("/privacy"),
    entry("/terms"),
    ...items.map((p) => entry(`/p/${p.slug}`, p.publishedAt)),
    ...articles.items.map((a) => entry(`/blog/${a.slug}`, a.publishedAt)),
  ];
}
