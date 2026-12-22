import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { FeedControls, filtersFor } from "@/components/feed-controls";
import { FeedGrid } from "@/components/feed-grid";
import { Hero } from "@/components/hero";
import { PromptTicker } from "@/components/prompt-ticker";
import { FEED_PAGE_SIZE, queryString } from "@/lib/query";
import { alternatesFor } from "@/lib/seo";
import { vnWeek } from "@/lib/week";
import { backend, getViewer } from "@/server/backend";
import type { FeedPage } from "@/server/api-types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternatesFor(locale, "") };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewerP = getViewer();
  const f = await filtersFor(await searchParams, viewerP, "/");
  const query = { tab: f.tab, kind: f.kind, model: f.model, lang: f.lang, q: f.q };
  const first = f.tab === "mix" && !f.q && !f.kind && !f.model && !f.lang;

  const [viewer, page, trending, models, latestSerial, t, format] = await Promise.all([
    viewerP,
    backend.feed({ ...query, limit: FEED_PAGE_SIZE }).catch((): FeedPage | null => null),
    first ? backend.feed({ tab: "top-week", limit: 12 }).catch((): FeedPage | null => null) : null,
    backend.models(),
    backend.latestSerial(),
    getTranslations("feed"),
    getFormatter(),
  ]);

  const { week, monday, sunday } = vnWeek();
  const range = format.dateTimeRange(monday, sunday, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const items = page?.items ?? [];
  // The two big cards on top look best with a picture; text-only prompts fill in when there is none.
  const showable = items.filter((p) => p.media.kind !== "video" || p.media.poster);
  const stack = [
    ...showable.filter((p) => p.media.src || p.media.poster),
    ...showable.filter((p) => !p.media.src && !p.media.poster),
  ];
  const filtered = Boolean(f.kind || f.model || f.lang);

  return (
    <>
      {first ? (
        <>
          <Hero week={week} stack={stack.slice(0, 2)} />
          <PromptTicker items={trending?.items.length ? trending.items : items} />
        </>
      ) : null}
      <section className="wrap" aria-labelledby="feed-title">
        <div className="border-ink flex flex-col gap-6 border-b pt-8 pb-6 md:pt-14">
          <h2
            id="feed-title"
            className="font-display text-[32px] leading-none font-extrabold tracking-[-0.02em] md:text-[44px]"
          >
            {t("week", { week })}
            <small className="text-ink-muted ml-3 hidden align-middle font-mono text-[13px] font-medium tracking-[0.08em] md:inline">
              {t("weekSub", { range })}
            </small>
          </h2>
          <FeedControls pathname="/" filters={f} models={models} signedIn={Boolean(viewer)} />
        </div>
        <FeedGrid
          key={queryString(query)}
          initial={page}
          endpoint={`/prompts${queryString({ ...query, limit: FEED_PAGE_SIZE })}`}
          signedIn={Boolean(viewer)}
          latestSerial={latestSerial}
          emptyText={
            f.q
              ? t("none", { q: f.q })
              : f.tab === "following"
                ? t("followingEmpty")
                : filtered
                  ? t("noneFiltered")
                  : t("end")
          }
        />
      </section>
    </>
  );
}
