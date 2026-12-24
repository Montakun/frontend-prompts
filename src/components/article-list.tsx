import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Article } from "@/server/api-types";

/** Blog posts as a ruled list: date and reading time on the left, title and first lines right. */
export function ArticleList({ items, byline = true }: { items: Article[]; byline?: boolean }) {
  const t = useTranslations("blog");
  const tl = useTranslations("lang");
  const locale = useLocale();
  const format = useFormatter();
  return (
    <ol className={byline ? "border-ink border-t" : undefined}>
      {items.map((a) => (
        <li
          key={a.id}
          data-testid="article"
          className="border-rule grid gap-x-10 gap-y-2 border-b py-7 md:grid-cols-[180px_minmax(0,1fr)]"
        >
          <p className="text-ink-muted flex flex-wrap gap-x-2 text-sm md:flex-col md:pt-1.5">
            <time dateTime={a.publishedAt}>
              {format.dateTime(new Date(a.publishedAt), {
                dateStyle: "medium",
                timeZone: "Asia/Ho_Chi_Minh",
              })}
            </time>
            <span>{t("readMinutes", { n: a.readMinutes })}</span>
            {a.lang !== locale ? <span>{t("writtenIn", { lang: tl(a.lang) })}</span> : null}
          </p>
          <div className="min-w-0" lang={a.lang}>
            <h2 className="font-display text-[24px] leading-snug font-extrabold tracking-[-0.01em] text-balance">
              <Link href={`/blog/${a.slug}`} className="hover:underline">
                {a.title}
              </Link>
            </h2>
            <p className="mt-1.5 line-clamp-3 max-w-[68ch] break-words">{a.excerpt}</p>
            <p className="text-ink-muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {byline ? (
                <Link
                  href={`/u/${a.author.handle}`}
                  className="text-ink font-medium hover:underline"
                >
                  {a.author.displayName}
                </Link>
              ) : null}
              {a.tags.map((tag) => (
                <Link
                  key={tag}
                  href={{ pathname: "/blog", query: { tag } }}
                  className="font-mono text-[13px] hover:underline"
                >
                  #{tag}
                </Link>
              ))}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
