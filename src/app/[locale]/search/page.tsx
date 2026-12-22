import { buttonClass, SearchIcon } from "@montakun/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { type ComponentProps, Suspense } from "react";
import { FeedControls, filtersFor } from "@/components/feed-controls";
import { FeedGrid } from "@/components/feed-grid";
import { SearchTips } from "@/components/search-tips";
import { promptNumber } from "@/lib/format";
import { numberIn } from "@/lib/search-number";
import { FeedSkeleton } from "@/components/page-skeleton";
import { queryString } from "@/lib/query";
import { backend, getViewer } from "@/server/backend";
import type { FeedPage } from "@/server/api-types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("search"), robots: { index: false } };
}

/** Full-text search (unaccent) combined with the same filters and the same feed (T-SR-01). */
export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewerP = getViewer();
  const f = await filtersFor(await searchParams, viewerP, "/search");
  const query = { tab: f.tab, kind: f.kind, model: f.model, lang: f.lang, q: f.q };
  const page = f.q ? backend.feed(query).catch((): FeedPage | null => null) : null;
  const models = backend.models();
  const number = numberIn(f.q ?? "");
  const [viewer, t, tn, tf, latestSerial] = await Promise.all([
    viewerP,
    getTranslations("search"),
    getTranslations("nav"),
    getTranslations("feed"),
    backend.latestSerial(),
  ]);

  return (
    <section className="wrap pt-8 pb-16">
      <h1 className="font-display text-[32px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <form role="search" action="" className="mt-6 flex max-w-[720px] gap-2">
        {f.kind ? <input type="hidden" name="kind" value={f.kind} /> : null}
        {f.model?.map((m) => (
          <input key={m} type="hidden" name="model" value={m} />
        ))}
        {f.lang ? <input type="hidden" name="lang" value={f.lang} /> : null}
        <label className="border-ink bg-paper-raised flex h-11 flex-1 items-center gap-2 border px-3">
          <SearchIcon />
          <span className="sr-only">{tn("search")}</span>
          <input
            name="q"
            type="search"
            defaultValue={f.q}
            placeholder={tn("searchPlaceholder")}
            className="placeholder:text-ink-muted min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
        <button className={buttonClass("muc")}>{t("submit")}</button>
      </form>
      <p className="text-ink-muted mt-3 max-w-[720px] text-sm">
        {t("prompt", { number: promptNumber(latestSerial || 1) })}
      </p>
      {f.q ? null : <SearchTips latestSerial={latestSerial} className="mt-6 max-w-[480px]" />}
      {f.q ? (
        <>
          <div className="border-ink mt-8 border-b pb-6">
            <FeedControls
              pathname="/search"
              filters={f}
              models={models}
              signedIn={Boolean(viewer)}
            />
          </div>
          <Suspense fallback={<FeedSkeleton />}>
            <Results
              key={queryString(query)}
              page={page}
              endpoint={`/prompts${queryString(query)}`}
              signedIn={Boolean(viewer)}
              emptyText={
                number === null
                  ? tf("none", { q: f.q })
                  : tf("noneNumber", { number: promptNumber(number) })
              }
              endText={null}
            />
          </Suspense>
        </>
      ) : null}
    </section>
  );
}

async function Results({
  page,
  ...rest
}: { page: Promise<FeedPage | null> | null } & Omit<ComponentProps<typeof FeedGrid>, "initial">) {
  return <FeedGrid initial={await page} {...rest} />;
}
