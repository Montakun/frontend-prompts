import { buttonClass, SearchIcon } from "@montakun/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { type ComponentProps, Suspense } from "react";
import { RowsSkeleton } from "@/components/page-skeleton";
import { SkillResults } from "@/components/skill-results";
import { Link } from "@/i18n/navigation";
import { one, queryString } from "@/lib/query";
import { alternatesFor } from "@/lib/seo";
import { backend } from "@/server/backend";
import { SKILL_SORTS, SKILL_TYPES, type SkillSort, type SkillType } from "@/server/api-types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("skills"), alternates: alternatesFor(locale, "/skills") };
}

export default async function SkillsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const q = one(sp.q)?.trim().slice(0, 100) || undefined;
  const typeRaw = one(sp.type);
  const type = SKILL_TYPES.includes(typeRaw as SkillType) ? (typeRaw as SkillType) : undefined;
  const sortRaw = one(sp.sort);
  const sort = SKILL_SORTS.includes(sortRaw as SkillSort) ? (sortRaw as SkillSort) : undefined;
  const endpoint = `/skills${queryString({ q, type, sort })}`;
  const page = backend.skills({ q, type, sort }).catch(() => ({ items: [], nextCursor: null }));
  const t = await getTranslations("skills");

  return (
    <section className="wrap py-10 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
            {t("title")}
          </h1>
          <p className="text-ink-muted mt-2 max-w-[60ch]">{t("intro")}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/post/skill" className={buttonClass("vien")}>
            {t("share")}
          </Link>
          <Link href="/post/workflow" className={buttonClass("vien")}>
            {t("shareWorkflow")}
          </Link>
        </div>
      </div>
      <form role="search" className="mt-6 flex max-w-[900px] flex-col gap-2 sm:flex-row">
        <label className="border-ink bg-paper-raised flex h-11 flex-1 items-center gap-2 border px-3">
          <SearchIcon />
          <span className="sr-only">{t("search")}</span>
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("searchPlaceholder")}
            className="placeholder:text-ink-muted min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
        <label className="sr-only" htmlFor="skill-type">
          {t("type")}
        </label>
        <select
          id="skill-type"
          name="type"
          defaultValue={type ?? ""}
          className="field h-11 sm:w-56"
        >
          <option value="">{t("anyType")}</option>
          {SKILL_TYPES.map((s) => (
            <option key={s} value={s}>
              {t(`type_${s}`)}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="skill-sort">
          {t("sort")}
        </label>
        <select
          id="skill-sort"
          name="sort"
          defaultValue={sort ?? "new"}
          className="field h-11 sm:w-44"
        >
          {SKILL_SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`sort_${s}`)}
            </option>
          ))}
        </select>
        <button className={buttonClass("muc")}>{t("search")}</button>
      </form>
      <div className="mt-8">
        <Suspense fallback={<RowsSkeleton />}>
          <Results key={endpoint} page={page} endpoint={endpoint} emptyText={t("empty")} />
        </Suspense>
      </div>
    </section>
  );
}

async function Results({
  page,
  endpoint,
  emptyText,
}: {
  page: Promise<ComponentProps<typeof SkillResults>["initial"]>;
  endpoint: string;
  emptyText: string;
}) {
  const initial = await page;
  return initial.items.length ? (
    <SkillResults initial={initial} endpoint={endpoint} />
  ) : (
    <p className="brush text-ink-muted py-10 text-[28px]">{emptyText}</p>
  );
}
