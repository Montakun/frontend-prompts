import { buttonClass } from "@montakun/ui";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AdminActions, AdminSettingsForm } from "@/components/admin-actions";
import { AdminArticles } from "@/components/admin-articles";
import { AdminComments } from "@/components/admin-comments";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminOverview } from "@/components/admin-overview";
import { PromptCard } from "@/components/prompt-card";
import { Link } from "@/i18n/navigation";
import { one } from "@/lib/query";
import { backend, getViewer } from "@/server/backend";
import {
  ARTICLE_QUEUES,
  COMMENT_QUEUES,
  FEEDBACK_STATUSES,
  type AdminQueueType,
} from "@/server/api-types";
import { promptNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("admin"), robots: { index: false, follow: false } };
}

const QUEUES: AdminQueueType[] = ["reports", "flagged", "milestone"];
type View =
  AdminQueueType | "overview" | "comments" | "articles" | "feedback" | "audit" | "settings";

/** Site overview and moderation desk (SRS screen 7, T-MO-03). Anyone but an admin gets a plain 404. */
export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await getViewer();
  if (viewer?.role !== "admin") notFound();
  const sp = await searchParams;
  const raw = one(sp.view);
  const view: View =
    raw === "comments" ||
    raw === "articles" ||
    raw === "feedback" ||
    raw === "audit" ||
    raw === "settings" ||
    QUEUES.includes(raw as AdminQueueType)
      ? (raw as View)
      : "overview";
  const cursor = one(sp.cursor);
  const [t, tr, ts, format] = await Promise.all([
    getTranslations("admin"),
    getTranslations("report"),
    getTranslations("status"),
    getFormatter(),
  ]);
  const queue = QUEUES.includes(view as AdminQueueType)
    ? await backend.adminQueue(view as AdminQueueType, cursor)
    : null;
  const status = FEEDBACK_STATUSES.find((s) => s === one(sp.status)) ?? "new";
  const feedback = view === "feedback" ? await backend.adminFeedback(status, cursor) : null;
  const articleQueue = ARTICLE_QUEUES.find((q) => q === one(sp.queue)) ?? "pending";
  const articles = view === "articles" ? await backend.adminArticles(articleQueue, cursor) : null;
  const commentQueue = COMMENT_QUEUES.find((q) => q === one(sp.queue)) ?? "reported";
  const comments = view === "comments" ? await backend.adminComments(commentQueue, cursor) : null;
  const overview = view === "overview" ? await backend.adminOverview() : null;
  const audit = view === "audit" ? await backend.adminAudit(cursor) : null;
  const settings = view === "settings" ? await backend.adminSettings() : null;
  const nextCursor = (queue ?? comments ?? articles ?? feedback ?? audit)?.nextCursor;
  const tabs: { key: View; label: string }[] = [
    { key: "overview", label: t("overview") },
    ...QUEUES.map((q) => ({ key: q, label: t(q) })),
    { key: "comments", label: t("comments") },
    { key: "articles", label: t("articles") },
    { key: "feedback", label: t("feedback") },
    { key: "audit", label: t("audit") },
    { key: "settings", label: t("settings") },
  ];

  return (
    <section className="wrap py-10 md:py-16">
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <nav aria-label={t("queues")} className="tabs mt-6">
        {tabs.map((x) => (
          <Link
            key={x.key}
            href={{ pathname: "/admin", query: { view: x.key } }}
            aria-current={view === x.key ? "page" : undefined}
          >
            {x.label}
          </Link>
        ))}
      </nav>

      {overview ? <AdminOverview data={overview} /> : null}

      {queue ? (
        queue.items.length === 0 ? (
          <p className="brush text-ink-muted mt-10 text-[28px]">{t("empty")}</p>
        ) : (
          <ol className="mt-6 flex flex-col">
            {queue.items.map((item) => (
              <li
                key={item.prompt.id}
                data-testid="admin-item"
                className="border-rule grid gap-6 border-b py-8 md:grid-cols-[220px_minmax(0,1fr)_minmax(0,1fr)]"
              >
                <PromptCard prompt={item.prompt} sizes="220px" />
                <div className="min-w-0">
                  <p className="font-mono text-xs tracking-[0.1em]">
                    {promptNumber(item.prompt.serial)} · {ts(item.prompt.status)} ·{" "}
                    {t("validLikes", { n: format.number(Math.round(item.validLikes)) })}
                  </p>
                  <p className="mt-1 font-semibold">
                    {t("reportsCount", { count: item.reports.length })}
                  </p>
                  <ul className="mt-2 flex flex-col gap-2 text-sm">
                    {item.reports.map((r, i) => (
                      <li key={i} className="border-rule border-t border-l-0 border-dashed pt-2">
                        <b>{tr(r.reason)}</b> · {r.reporter.displayName} ·{" "}
                        {format.dateTime(new Date(r.createdAt), { dateStyle: "medium" })}
                        {r.note ? <p className="text-ink-muted mt-0.5">{r.note}</p> : null}
                      </li>
                    ))}
                  </ul>
                </div>
                <AdminActions
                  promptId={item.prompt.id}
                  authorId={item.prompt.author.id}
                  status={item.prompt.status}
                  reported={item.reports.length > 0}
                />
              </li>
            ))}
          </ol>
        )
      ) : null}

      {comments ? <AdminComments data={comments} queue={commentQueue} /> : null}

      {articles ? <AdminArticles data={articles} queue={articleQueue} /> : null}

      {feedback ? <AdminFeedback data={feedback} status={status} /> : null}

      {audit ? (
        <div className="mt-6">
          <a
            href="/api/admin/audit?format=csv"
            download="montakun-audit.csv"
            className={buttonClass("muc")}
          >
            {t("auditCsv")}
          </a>
          {audit.items.length === 0 ? (
            <p className="text-ink-muted mt-6">{t("auditEmpty")}</p>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-ink text-ink-muted border-b">
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("when")}
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("who")}
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("action")}
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("target")}
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      {t("note")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {audit.items.map((a) => (
                    <tr key={a.id} className="border-rule border-b border-dashed">
                      <td className="py-2 pr-4 font-mono whitespace-nowrap">
                        {format.dateTime(new Date(a.createdAt), {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="py-2 pr-4">
                        {a.actor ? (a.actor === "system" ? t("systemActor") : `@${a.actor}`) : "—"}
                      </td>
                      <td className="py-2 pr-4 font-mono">{a.action}</td>
                      <td className="py-2 pr-4 font-mono text-xs">
                        {a.targetType ?? ""} {a.targetId?.slice(0, 8) ?? ""}
                      </td>
                      <td className="py-2">{a.reason ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {view === "settings" ? (
        <div className="mt-8">
          <AdminSettingsForm initial={settings ?? {}} />
        </div>
      ) : null}

      {nextCursor ? (
        <Link
          href={{
            pathname: "/admin",
            query: {
              view,
              ...(feedback ? { status } : {}),
              ...(articles ? { queue: articleQueue } : {}),
              ...(comments ? { queue: commentQueue } : {}),
              cursor: nextCursor,
            },
          }}
          className={buttonClass("vien", "mt-6")}
        >
          {t("more")}
        </Link>
      ) : null}
    </section>
  );
}
