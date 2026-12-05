import { isoWeek, promptKindSchema } from "@montaku/core";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Feed } from "@/components/feed";
import { Hero } from "@/components/hero";
import { KindFilters } from "@/components/kind-filters";
import { SerialBand } from "@/components/serial-band";
import { backend, getViewer } from "@/server/backend";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const kind = promptKindSchema.safeParse(one(sp.kind)).data;
  const q = one(sp.q)?.trim().slice(0, 200) || undefined;
  const cursor = one(sp.cursor);

  const [page, viewer, t, format] = await Promise.all([
    backend.feed({ kind, q, cursor }),
    getViewer(),
    getTranslations("feed"),
    getFormatter(),
  ]);

  const now = new Date();
  const week = isoWeek(now);
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const range = format.dateTimeRange(monday, sunday, { month: "short", day: "numeric" });

  const first = !q && !cursor && !kind;
  const stack = page.items.filter((p) => p.kind === "video" || p.kind === "image");

  return (
    <>
      {first ? (
        <>
          <Hero week={week} stack={stack.slice(0, 2)} />
          <SerialBand items={page.items} />
        </>
      ) : null}
      <section className="wrap">
        <div className="border-ink flex flex-col items-start justify-between gap-6 border-b pt-8 pb-6 md:flex-row md:items-end md:pt-14">
          <h2 className="font-display text-[32px] leading-none font-extrabold tracking-[-0.02em] md:text-[44px]">
            {t("week", { week })}
            <small className="text-ink-muted ml-3 hidden align-middle font-mono text-[13px] font-medium tracking-[0.08em] md:inline">
              {t("weekSub", { range })}
            </small>
          </h2>
          <KindFilters active={kind} q={q} />
        </div>
        <Feed
          page={page}
          q={q}
          signedIn={Boolean(viewer)}
          moreHref={{
            pathname: "/",
            query: { ...(kind ? { kind } : {}), ...(q ? { q } : {}) },
          }}
        />
      </section>
    </>
  );
}
