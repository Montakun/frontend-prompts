import { cx } from "@montakun/ui";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { AdminOverview as Overview } from "@/server/api-types";

const KINDS = ["image", "video", "app", "agent", "skill"] as const;
const HOSTS = { render: "Render", fly: "Fly.io", local: "Local" } as const;

/** Site numbers for admins: people, prompts by kind, activity, open work and the last 14 days. */
export async function AdminOverview({ data: d }: { data: Overview }) {
  const [t, ts, format] = await Promise.all([
    getTranslations("adminOverview"),
    getTranslations("status"),
    getFormatter(),
  ]);
  const n = (v: number) => format.number(v);
  const day = (iso: string) =>
    format.dateTime(new Date(`${iso}T00:00:00Z`), {
      day: "numeric",
      month: "numeric",
      timeZone: "UTC",
    });
  const { users, prompts, activity, queues, daily, system } = d;
  const share = users.total ? users.contributors / users.total : 0;
  const kinds = KINDS.map((key) => ({ key, value: prompts.byKind[key] }));
  const top = Math.max(1, ...kinds.map((k) => k.value));

  return (
    <div className="mt-8 flex flex-col gap-12">
      <dl className="border-ink grid grid-cols-2 border-t lg:grid-cols-4">
        <Stat
          label={t("users")}
          value={n(users.total)}
          sub={t("newThisWeek", { n: n(users.new7d) })}
        />
        <Stat
          label={t("contributors")}
          value={n(users.contributors)}
          sub={t("contributorsShare", {
            share: format.number(share, { style: "percent", maximumFractionDigits: 0 }),
          })}
        />
        <Stat
          label={t("prompts")}
          value={n(prompts.total)}
          sub={t("newThisWeek", { n: n(prompts.published7d) })}
        />
        <Stat
          label={t("open")}
          value={n(
            queues.reports + queues.pending + (queues.articles ?? 0) + (queues.comments ?? 0),
          )}
          sub={
            <>
              <Link href={{ pathname: "/admin", query: { view: "reports" } }} className="underline">
                {t("openDetail", { reports: n(queues.reports), pending: n(queues.pending) })}
              </Link>
              {queues.articles ? (
                <>
                  {", "}
                  <Link
                    href={{ pathname: "/admin", query: { view: "articles" } }}
                    className="underline"
                  >
                    {t("openArticles", { count: queues.articles })}
                  </Link>
                </>
              ) : null}
              {queues.comments ? (
                <>
                  {", "}
                  <Link
                    href={{ pathname: "/admin", query: { view: "comments" } }}
                    className="underline"
                  >
                    {t("openComments", { count: queues.comments })}
                  </Link>
                </>
              ) : null}
            </>
          }
        />
      </dl>

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="by-kind">
          <Heading id="by-kind" title={t("byKind")} sub={t("byKindSub")} />
          <table className="mt-5 w-full border-collapse text-[15px]">
            <thead className="sr-only">
              <tr>
                <th scope="col">{t("kind")}</th>
                <th scope="col">{t("prompts")}</th>
              </tr>
            </thead>
            <tbody>
              {kinds.map(({ key, value }) => (
                <tr
                  key={key}
                  title={`${t(key)}: ${n(value)} (${format.number(prompts.total ? value / prompts.total : 0, { style: "percent", maximumFractionDigits: 1 })})`}
                  className="hover:bg-paper-deep/60"
                >
                  <th scope="row" className="w-[88px] py-2 text-left font-normal">
                    {t(key)}
                  </th>
                  <td className="py-2">
                    <span className="flex items-center gap-2.5">
                      <span className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span
                          aria-hidden
                          className="bg-tem h-5 shrink rounded-r-[4px]"
                          style={{ width: `${(value / top) * 100}%`, minWidth: value ? 2 : 0 }}
                        />
                        <span className="tabular-nums">{n(value)}</span>
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-ink-muted mt-4 text-sm">
            {t("origin", { members: n(prompts.byMembers), imported: n(prompts.imported) })}
          </p>
        </section>

        <section aria-labelledby="daily" className="min-w-0">
          <Heading id="daily" title={t("daily")} sub={t("dailySub")} />
          <div className="mt-5 grid gap-8 sm:grid-cols-2">
            {(["users", "prompts"] as const).map((key) => (
              <Columns
                key={key}
                title={t(key === "users" ? "newUsers" : "newPrompts")}
                points={daily.map((p) => ({ label: day(p.day), value: p[key] }))}
                format={n}
              />
            ))}
          </div>
          <details className="mt-5 text-sm">
            <summary className="cursor-pointer underline">{t("asTable")}</summary>
            <table className="mt-3 w-full border-collapse text-left">
              <thead>
                <tr className="border-ink text-ink-muted border-b">
                  <th scope="col" className="py-1.5 font-medium">
                    {t("day")}
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    {t("newUsers")}
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    {t("newPrompts")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...daily].reverse().map((p) => (
                  <tr key={p.day} className="border-rule border-b">
                    <td className="py-1.5">{day(p.day)}</td>
                    <td className="py-1.5 text-right tabular-nums">{n(p.users)}</td>
                    <td className="py-1.5 text-right tabular-nums">{n(p.prompts)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
      </div>

      <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-3">
        <List
          title={t("activity")}
          rows={[
            [t("likes"), n(activity.likes)],
            [t("saves"), n(activity.saves)],
            [t("comments"), n(activity.comments)],
            [t("copies"), n(activity.copies)],
            [t("tryRuns"), n(activity.tryRuns)],
            ...(users.videoNews === undefined
              ? []
              : [[t("videoNews"), n(users.videoNews)] as [string, string]]),
          ]}
        />
        <List
          title={t("byStatus")}
          rows={(["published", "pending_review", "draft", "hidden", "removed"] as const).map(
            (st) => [ts(st), n(prompts.byStatus[st] ?? 0)],
          )}
        />
        <List
          title={t("system")}
          rows={[
            [t("server"), HOSTS[system.host] ?? system.host],
            [t("skillsListed"), n(d.skills)],
            [t("banned"), n(users.banned)],
            [
              t("updated"),
              format.dateTime(new Date(d.generatedAt), {
                timeStyle: "short",
                dateStyle: "short",
                timeZone: "Asia/Ho_Chi_Minh",
              }),
            ],
          ]}
        />
      </div>
    </div>
  );
}

function Heading({ id, title, sub }: { id?: string; title: string; sub?: string }) {
  return (
    <>
      <h2 id={id} className="font-display text-[22px] font-bold tracking-tight">
        {title}
      </h2>
      {sub ? <p className="text-ink-muted mt-0.5 text-sm">{sub}</p> : null}
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: ReactNode }) {
  return (
    <div className="border-rule flex flex-col border-b py-5 pr-4">
      <dt className="text-ink-muted text-sm">{label}</dt>
      <dd className="mt-1">
        <span className="block text-[34px] leading-tight font-semibold md:text-[40px]">
          {value}
        </span>
        <span className="text-ink-muted mt-1 block text-sm">{sub}</span>
      </dd>
    </div>
  );
}

function List({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section>
      <Heading title={title} />
      <dl className="mt-3">
        {rows.map(([k, v]) => (
          <div key={k} className="border-rule flex justify-between gap-4 border-b py-2 text-[15px]">
            <dt>{k}</dt>
            <dd className="tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** One measure per day. Hovering a day shows its value; the table under the charts has them all. */
function Columns({
  title,
  points,
  format,
}: {
  title: string;
  points: { label: string; value: number }[];
  format: (v: number) => string;
}) {
  const max = Math.max(...points.map((p) => p.value));
  const peak = points.findLastIndex((p) => p.value === max);
  const total = points.reduce((a, p) => a + p.value, 0);
  return (
    <figure>
      <figcaption className="flex items-baseline justify-between gap-2 text-sm">
        <span>{title}</span>
        <span className="font-semibold">{format(total)}</span>
      </figcaption>
      <div className="border-ink mt-2 flex h-[132px] items-end border-b pt-5" aria-hidden>
        {points.map((p, i) => (
          <div
            key={p.label}
            className="group relative flex h-full flex-1 items-end justify-center px-px"
          >
            <span
              className="bg-tem group-hover:bg-ink relative block w-full max-w-6 rounded-t-[4px]"
              style={{ height: max ? `${(p.value / max) * 100}%` : 0, minHeight: p.value ? 2 : 0 }}
            >
              {i === peak && max > 0 ? (
                <span className="absolute inset-x-0 -top-5 flex justify-center text-xs group-hover:invisible">
                  {format(p.value)}
                </span>
              ) : null}
            </span>
            <span
              className={cx(
                "bg-ink text-paper pointer-events-none absolute -top-1 z-10 hidden px-2 py-1 text-xs whitespace-nowrap group-hover:block",
                i < 3 ? "left-0" : i > points.length - 4 ? "right-0" : "left-1/2 -translate-x-1/2",
              )}
            >
              <b>{format(p.value)}</b> · {p.label}
            </span>
          </div>
        ))}
      </div>
      <div className="text-ink-muted mt-1 flex justify-between text-xs" aria-hidden>
        <span>{points[0]?.label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>
    </figure>
  );
}
