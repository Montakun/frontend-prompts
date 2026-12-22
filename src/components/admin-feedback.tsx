import { cx } from "@montakun/ui";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  FEEDBACK_STATUSES,
  type FeedbackItem,
  type FeedbackStatus,
  type Page,
} from "@/server/api-types";
import { FeedbackDoneButton } from "./feedback-done-button";

/** Admin page, tab Feedback: what people wrote about the site, by status, newest first. */
export async function AdminFeedback({
  data,
  status,
}: {
  data: Page<FeedbackItem>;
  status: FeedbackStatus;
}) {
  const [t, format] = await Promise.all([getTranslations("feedback"), getFormatter()]);
  return (
    <>
      <nav aria-label={t("filter")} className="mt-6 flex flex-wrap gap-x-5 text-sm">
        {FEEDBACK_STATUSES.map((s) => (
          <Link
            key={s}
            href={{ pathname: "/admin", query: { view: "feedback", status: s } }}
            aria-current={s === status ? "page" : undefined}
            className={cx(
              "flex min-h-11 items-center",
              s === status
                ? "font-semibold underline underline-offset-4"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {t(`status_${s}`)}
          </Link>
        ))}
      </nav>
      {status === "flagged" ? (
        <p className="text-ink-muted mt-1 max-w-[70ch] text-sm">{t("flaggedHint")}</p>
      ) : null}
      {data.items.length === 0 ? (
        <p className="text-ink-muted mt-8">{t("empty")}</p>
      ) : (
        <ol className="mt-2 flex flex-col">
          {data.items.map((f) => (
            <li
              key={f.id}
              data-testid="feedback-item"
              className="border-rule grid gap-4 border-b py-6 md:grid-cols-[minmax(0,1fr)_auto]"
            >
              <div className="min-w-0">
                <p className="text-sm">
                  <b>{t(`kind_${f.kind}`)}</b> ·{" "}
                  <Link href={`/u/${f.author.handle}`} className="underline underline-offset-2">
                    @{f.author.handle}
                  </Link>{" "}
                  ·{" "}
                  {format.dateTime(new Date(f.createdAt), {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </p>
                <p className="mt-2 max-w-[75ch] break-words whitespace-pre-wrap">{f.message}</p>
                {f.page ? (
                  <a
                    href={f.page}
                    className="text-ink-muted mt-2 inline-block font-mono text-[13px] break-all underline underline-offset-2"
                  >
                    {f.page}
                  </a>
                ) : null}
              </div>
              <FeedbackDoneButton id={f.id} status={f.status} />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
