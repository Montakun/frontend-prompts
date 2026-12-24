import { Avatar } from "@montakun/ui";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { RowsSkeleton } from "@/components/page-skeleton";
import { PromptCard } from "@/components/prompt-card";
import { Link } from "@/i18n/navigation";
import { one } from "@/lib/query";
import { alternatesFor } from "@/lib/seo";
import { TEAM_PICKS } from "@/lib/team-picks";
import { backend, getViewer } from "@/server/backend";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("leaderboard"), alternates: alternatesFor(locale, "/leaderboard") };
}

/** Ranked by valid likes; never Credit (NFR-UI-08). */
export default async function LeaderboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const period = one((await searchParams).period) === "month" ? "month" : "week";
  const rows = backend.leaderboard(period).catch(() => []);
  const t = await getTranslations("leaderboard");

  return (
    <section className="wrap py-10 md:py-16">
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <p className="text-ink-muted mt-2 max-w-[60ch]">{t("intro")}</p>
      <nav aria-label={t("periods")} className="tabs mt-8 max-w-[760px]">
        {(["week", "month"] as const).map((p) => (
          <Link
            key={p}
            href={{ pathname: "/leaderboard", query: p === "week" ? {} : { period: p } }}
            aria-current={period === p ? "page" : undefined}
          >
            {t(p)}
          </Link>
        ))}
      </nav>
      <Suspense fallback={<RowsSkeleton />}>
        <Ranking key={period} pending={rows} />
      </Suspense>
    </section>
  );
}

async function Ranking({ pending }: { pending: ReturnType<typeof backend.leaderboard> }) {
  const [t, format, rows] = await Promise.all([
    getTranslations("leaderboard"),
    getFormatter(),
    pending,
  ]);
  return rows.length === 0 ? (
    <>
      <p className="brush text-ink-muted mt-10 text-[28px]">{t("empty")}</p>
      <TeamPicks />
    </>
  ) : (
    <table className="mt-6 w-full max-w-[760px] border-collapse text-left">
      <thead>
        <tr className="text-ink-muted border-ink border-b text-sm">
          <th scope="col" className="w-16 py-2 font-medium">
            {t("rank")}
          </th>
          <th scope="col" className="py-2 font-medium">
            {t("creator")}
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            {t("validLikes")}
          </th>
          <th scope="col" className="hidden py-2 pl-6 text-right font-medium sm:table-cell">
            {t("prompts")}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.author.id} className="border-rule border-b border-dashed">
            <td className="py-3 font-mono text-lg tabular-nums">
              {r.rank <= 3 ? (
                <span className="border-son text-ink inline-grid h-9 w-9 rotate-[-6deg] place-items-center rounded-full border-2">
                  {r.rank}
                </span>
              ) : (
                String(r.rank).padStart(2, "0")
              )}
            </td>
            <td className="py-3">
              <Link
                href={`/u/${r.author.handle}`}
                className="flex items-center gap-3 font-semibold hover:underline"
              >
                <Avatar name={r.author.displayName} src={r.author.avatarUrl} size={36} />
                <span>
                  {r.author.displayName}
                  <span className="text-ink-muted block font-mono text-xs font-normal">
                    @{r.author.handle}
                  </span>
                </span>
              </Link>
            </td>
            <td className="py-3 text-right font-mono tabular-nums">
              {format.number(Math.round(r.validLikes))}
            </td>
            <td className="hidden py-3 pl-6 text-right font-mono tabular-nums sm:table-cell">
              {format.number(r.prompts)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Something to open while nobody is ranked. Clearly ours, not a ranking. */
async function TeamPicks() {
  const [t, viewer, found] = await Promise.all([
    getTranslations("leaderboard"),
    getViewer(),
    Promise.all(TEAM_PICKS.map((slug) => backend.ticket(slug).catch(() => null))),
  ]);
  const picks = found.flatMap((p) => (p?.status === "published" ? [p] : []));
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="team-picks" className="mt-12">
      <h2 id="team-picks" className="font-display text-[24px] font-extrabold tracking-[-0.01em]">
        {t("picksTitle")}
      </h2>
      <p className="text-ink-muted mt-1.5 max-w-[60ch]">{t("picksIntro")}</p>
      <ul className="mt-6 grid grid-cols-2 items-start gap-4 lg:grid-cols-4">
        {picks.map((p) => (
          <li key={p.id} className="min-w-0">
            <PromptCard prompt={p} ratio={1} signedIn={Boolean(viewer)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
