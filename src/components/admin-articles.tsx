import { cx } from "@montakun/ui";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  ARTICLE_QUEUES,
  type AdminArticle,
  type ArticleQueue,
  type Page,
} from "@/server/api-types";
import { AdminActions } from "./admin-actions";
import { CheckReasons } from "./check-reasons";

/** Admin page, tab Blog: posts to review, reported or taken down, with what the check said. */
export async function AdminArticles({
  data,
  queue,
}: {
  data: Page<AdminArticle>;
  queue: ArticleQueue;
}) {
  const [t, ta, tr, ts, format] = await Promise.all([
    getTranslations("blog"),
    getTranslations("admin"),
    getTranslations("report"),
    getTranslations("status"),
    getFormatter(),
  ]);
  return (
    <>
      <nav aria-label={ta("queues")} className="mt-6 flex flex-wrap gap-x-5 text-sm">
        {ARTICLE_QUEUES.map((q) => (
          <Link
            key={q}
            href={{ pathname: "/admin", query: { view: "articles", queue: q } }}
            aria-current={q === queue ? "page" : undefined}
            className={cx(
              "flex min-h-11 items-center",
              q === queue
                ? "font-semibold underline underline-offset-4"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {t(`queue_${q}`)}
          </Link>
        ))}
      </nav>
      {data.items.length === 0 ? (
        <p className="text-ink-muted mt-8">{ta("empty")}</p>
      ) : (
        <ol className="mt-2 flex flex-col">
          {data.items.map((a) => (
            <li
              key={a.id}
              data-testid="admin-article"
              className="border-rule grid gap-6 border-b py-7 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
            >
              <div className="min-w-0">
                <p className="text-ink-muted text-sm">
                  {ts(a.status)} ·{" "}
                  <Link href={`/u/${a.author.handle}`} className="underline underline-offset-2">
                    @{a.author.handle}
                  </Link>{" "}
                  · {format.dateTime(new Date(a.publishedAt), { dateStyle: "medium" })}
                </p>
                <h2 className="font-display mt-1 text-[22px] font-extrabold">
                  <Link href={`/blog/${a.slug}`} className="hover:underline">
                    {a.title}
                  </Link>
                </h2>
                <p className="mt-1 max-w-[70ch] break-words">{a.excerpt}</p>
                {a.status === "pending_review" ? (
                  <div className="border-rule mt-4 border-t border-dashed pt-3 text-sm">
                    <CheckReasons check={a.check} />
                  </div>
                ) : null}
                {a.reports.length ? (
                  <>
                    <p className="mt-4 font-semibold">
                      {ta("reportsCount", { count: a.reports.length })}
                    </p>
                    <ul className="mt-1 flex flex-col gap-1.5 text-sm">
                      {a.reports.map((r, i) => (
                        <li key={i}>
                          <b>{tr(r.reason)}</b> · {r.reporter.displayName}
                          {r.note ? <p className="text-ink-muted">{r.note}</p> : null}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>
              <AdminActions
                articleId={a.id}
                authorId={a.author.id}
                status={a.status}
                reported={a.reports.length > 0}
              />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
