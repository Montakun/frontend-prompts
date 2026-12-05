import { buttonClass, SearchIcon } from "@montaku/ui";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Feed } from "@/components/feed";
import { backend, getViewer } from "@/server/backend";

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; cursor?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { q: raw, cursor } = await searchParams;
  const q = raw?.trim().slice(0, 200) || undefined;
  const [t, tn, viewer] = await Promise.all([
    getTranslations("search"),
    getTranslations("nav"),
    getViewer(),
  ]);
  const page = q ? await backend.feed({ q, cursor }) : null;

  return (
    <section className="wrap pt-8 pb-16">
      <h1 className="font-display text-[32px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <form role="search" className="mt-6 flex gap-2">
        <label className="border-ink bg-paper-raised flex h-11 flex-1 items-center gap-2 border px-3">
          <SearchIcon />
          <span className="sr-only">{tn("search")}</span>
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder={tn("searchPlaceholder")}
            className="placeholder:text-ink-muted min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
        <button className={buttonClass("muc")}>{t("submit")}</button>
      </form>
      {page ? (
        <Feed
          page={page}
          q={q}
          signedIn={Boolean(viewer)}
          moreHref={{ pathname: "/search", query: { q: q! } }}
        />
      ) : null}
    </section>
  );
}
