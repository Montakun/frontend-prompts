import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { type ComponentProps, Suspense } from "react";
import { FeedControls, filtersFor } from "@/components/feed-controls";
import { FeedGrid } from "@/components/feed-grid";
import { Hero, HeroStack } from "@/components/hero";
import { FeedSkeleton } from "@/components/page-skeleton";
import { PromptTicker, TickerPlaceholder } from "@/components/prompt-ticker";
import { FEED_PAGE_SIZE, queryString } from "@/lib/query";
import { alternatesFor } from "@/lib/seo";
import { vnWeek } from "@/lib/week";
import { backend, getViewer } from "@/server/backend";
import type { Card, FeedPage } from "@/server/api-types";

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

  // Started now, awaited where each is shown: the words of the page do not wait for them.
  const page = backend.feed({ ...query, limit: FEED_PAGE_SIZE }).catch((): FeedPage | null => null);
  const trending = first
    ? backend.feed({ tab: "top-week", limit: 12 }).catch((): FeedPage | null => null)
    : null;
  const models = backend.models();
  const [viewer, t, format] = await Promise.all([viewerP, getTranslations("feed"), getFormatter()]);

  const { week, monday, sunday } = vnWeek();
  const range = format.dateTimeRange(monday, sunday, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const filtered = Boolean(f.kind || f.model || f.lang);

  return (
    <>
      {first ? (
        <>
          <Hero
            week={week}
            stack={
              <Suspense>
                <Stack page={page} />
              </Suspense>
            }
          />
          <Suspense fallback={<TickerPlaceholder />}>
            <Trending trending={trending} page={page} />
          </Suspense>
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
        <Suspense fallback={<FeedSkeleton />}>
          <HomeFeed
            key={queryString(query)}
            page={page}
            endpoint={`/prompts${queryString({ ...query, limit: FEED_PAGE_SIZE })}`}
            signedIn={Boolean(viewer)}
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
        </Suspense>
      </section>
    </>
  );
}

type Pending = Promise<FeedPage | null>;

/** The two big cards on top look best with a picture; text-only prompts fill in when there is none. */
async function Stack({ page }: { page: Pending }) {
  const showable = ((await page)?.items ?? []).filter(
    (p) => p.media.kind !== "video" || p.media.poster,
  );
  const pictured = (p: Card) => Boolean(p.media.src || p.media.poster);
  const cards = [...showable.filter(pictured), ...showable.filter((p) => !pictured(p))];
  return <HeroStack cards={cards.slice(0, 2)} />;
}

async function Trending({ trending, page }: { trending: Pending | null; page: Pending }) {
  const top = (await trending)?.items ?? [];
  return <PromptTicker items={top.length ? top : ((await page)?.items ?? [])} />;
}

async function HomeFeed({
  page,
  ...rest
}: { page: Pending } & Pick<
  ComponentProps<typeof FeedGrid>,
  "endpoint" | "signedIn" | "emptyText"
>) {
  const [initial, latestSerial] = await Promise.all([page, backend.latestSerial()]);
  return <FeedGrid initial={initial} latestSerial={latestSerial} {...rest} />;
}
