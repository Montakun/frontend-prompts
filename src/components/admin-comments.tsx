import { cx } from "@montakun/ui";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  COMMENT_QUEUES,
  type AdminComment,
  type CommentQueue,
  type Page,
} from "@/server/api-types";
import { AdminActions } from "./admin-actions";

/** Admin page, tab Comments: those people reported, and those that are hidden. */
export async function AdminComments({
  data,
  queue,
}: {
  data: Page<AdminComment>;
  queue: CommentQueue;
}) {
  const [t, tr, ts, format] = await Promise.all([
    getTranslations("admin"),
    getTranslations("report"),
    getTranslations("status"),
    getFormatter(),
  ]);
  return (
    <>
      <nav aria-label={t("queues")} className="mt-6 flex flex-wrap gap-x-5 text-sm">
        {COMMENT_QUEUES.map((q) => (
          <Link
            key={q}
            href={{ pathname: "/admin", query: { view: "comments", queue: q } }}
            aria-current={q === queue ? "page" : undefined}
            className={cx(
              "flex min-h-11 items-center",
              q === queue
                ? "font-semibold underline underline-offset-4"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {t(`commentQueue_${q}`)}
          </Link>
        ))}
      </nav>
      {data.items.length === 0 ? (
        <p className="text-ink-muted mt-8">{t("empty")}</p>
      ) : (
        <ol className="mt-2 flex flex-col">
          {data.items.map((c) => (
            <li
              key={c.id}
              data-testid="admin-comment"
              className="border-rule grid gap-6 border-b py-7 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
            >
              <div className="min-w-0">
                <p className="text-ink-muted text-sm">
                  {ts(c.status)} ·{" "}
                  <Link href={`/u/${c.author.handle}`} className="underline underline-offset-2">
                    @{c.author.handle}
                  </Link>{" "}
                  · {format.dateTime(new Date(c.createdAt), { dateStyle: "medium" })} ·{" "}
                  {t.rich("commentOn", {
                    title: c.prompt.title,
                    prompt: (chunks) => (
                      <Link href={`/p/${c.prompt.slug}`} className="underline underline-offset-2">
                        {chunks}
                      </Link>
                    ),
                  })}
                </p>
                <p className="mt-2 max-w-[70ch] break-words whitespace-pre-wrap">{c.body}</p>
                {c.reports.length ? (
                  <>
                    <p className="mt-4 font-semibold">
                      {t("reportsCount", { count: c.reports.length })}
                    </p>
                    <ul className="mt-1 flex flex-col gap-1.5 text-sm">
                      {c.reports.map((r, i) => (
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
                commentId={c.id}
                authorId={c.author.id}
                status={c.status}
                reported={c.reports.length > 0}
              />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
