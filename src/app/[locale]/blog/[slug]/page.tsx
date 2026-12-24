import { Avatar } from "@montakun/ui";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArticleOwnerActions } from "@/components/article-owner-actions";
import { CheckReasons } from "@/components/check-reasons";
import { Markdown } from "@/components/markdown";
import { ReportButton } from "@/components/report-dialog";
import { Link } from "@/i18n/navigation";
import { alternatesFor } from "@/lib/seo";
import { backend, getViewer } from "@/server/backend";

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const a = await backend.article(slug, locale).catch(() => null);
  if (!a) return {};
  const description = a.excerpt.slice(0, 160);
  return {
    title: a.title,
    description,
    alternates: alternatesFor(locale, `/blog/${slug}`),
    openGraph: {
      type: "article",
      title: a.title,
      description,
      publishedTime: a.publishedAt,
      authors: [a.author.displayName],
    },
    ...(a.status === "published" ? {} : { robots: { index: false } }),
  };
}

/** One blog post. Until it is public only its author and the admins can open it. */
export default async function ArticlePage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [a, viewer, t, ts, tl, format] = await Promise.all([
    backend.article(slug, locale),
    getViewer(),
    getTranslations("blog"),
    getTranslations("status"),
    getTranslations("lang"),
    getFormatter(),
  ]);
  if (!a) notFound();
  const mine = viewer?.id === a.author.id;
  const takenDown = a.status === "hidden" || a.status === "removed";

  return (
    <article className="wrap py-10 pb-20 md:py-16">
      <Link
        href="/blog"
        className="mb-6 inline-flex font-mono text-[13px] tracking-[0.06em] uppercase"
      >
        ← {t("title")}
      </Link>
      <h1
        lang={a.lang}
        className="font-display max-w-[24ch] text-[36px] leading-[1.12] font-extrabold tracking-[-0.02em] text-balance break-words md:text-[52px]"
      >
        {a.title}
      </h1>
      <p className="text-ink-muted mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Link
          href={`/u/${a.author.handle}`}
          className="text-ink inline-flex items-center gap-2 font-medium hover:underline"
        >
          <Avatar name={a.author.displayName} src={a.author.avatarUrl} size={28} />
          {a.author.displayName}
        </Link>
        <time dateTime={a.publishedAt}>
          {format.dateTime(new Date(a.publishedAt), {
            dateStyle: "long",
            timeZone: "Asia/Ho_Chi_Minh",
          })}
        </time>
        <span>{t("readMinutes", { n: a.readMinutes })}</span>
        {a.lang !== locale ? <span>{t("writtenIn", { lang: tl(a.lang) })}</span> : null}
      </p>

      {a.status !== "published" ? (
        <section className="border-ink mt-8 max-w-[68ch] border p-4">
          <h2 className="font-semibold">{takenDown ? ts(a.status) : t("heldTitle")}</h2>
          <div className="mt-1.5 text-sm">
            {takenDown ? <p>{t("takenDown")}</p> : <CheckReasons check={a.check} />}
          </div>
        </section>
      ) : null}

      <div lang={a.lang} className="mt-10">
        <Markdown text={a.body} />
      </div>

      <footer className="border-rule mt-12 flex max-w-[68ch] flex-wrap items-center justify-between gap-4 border-t pt-5">
        <ul aria-label={t("tags")} className="flex flex-wrap gap-2">
          {a.tags.map((tag) => (
            <li key={tag}>
              <Link href={{ pathname: "/blog", query: { tag } }} className="tag">
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
        {mine ? (
          <ArticleOwnerActions
            id={a.id}
            slug={a.slug}
            handle={a.author.handle}
            editable={!takenDown}
          />
        ) : a.status === "published" ? (
          <ReportButton articleId={a.id} signedIn={Boolean(viewer)} />
        ) : null}
      </footer>
    </article>
  );
}
