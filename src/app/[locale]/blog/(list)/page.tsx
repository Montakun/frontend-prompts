import { buttonClass } from "@montakun/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArticleResults } from "@/components/article-results";
import { Link } from "@/i18n/navigation";
import { one, queryString } from "@/lib/query";
import { alternatesFor } from "@/lib/seo";
import { backend } from "@/server/backend";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("blog"),
    description: t("blogDescription"),
    alternates: alternatesFor(locale, "/blog"),
  };
}

/** What members write about working with AI, newest first; ?tag= narrows it down. */
export default async function BlogPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tag =
    one((await searchParams).tag)
      ?.trim()
      .slice(0, 32) || undefined;
  const endpoint = `/articles${queryString({ tag, locale })}`;
  const [t, page] = await Promise.all([
    getTranslations("blog"),
    backend.articles({ tag, locale }).catch(() => ({ items: [], nextCursor: null })),
  ]);

  return (
    <section className="wrap py-10 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
            {t("title")}
          </h1>
          <p className="text-ink-muted mt-2 max-w-[60ch]">{t("intro")}</p>
        </div>
        <Link href="/post/blog" className={buttonClass("muc")}>
          {t("write_post")}
        </Link>
      </div>
      {tag ? (
        <p className="mt-6">
          {t("tagged", { tag })}{" "}
          <Link href="/blog" className="underline underline-offset-4">
            {t("allPosts")}
          </Link>
        </p>
      ) : null}
      <div className="mt-8">
        {page.items.length ? (
          <ArticleResults key={endpoint} initial={page} endpoint={endpoint} />
        ) : (
          <p className="brush text-ink-muted max-w-[34ch] py-10 text-[28px]">
            {t(tag ? "emptyTag" : "empty")}
          </p>
        )}
      </div>
    </section>
  );
}
