import { buttonClass, SearchIcon } from "@montaku/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SkillList } from "@/components/skill-list";
import { Link } from "@/i18n/navigation";
import { one } from "@/lib/query";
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
  const cursor = one(sp.cursor);
  const [t, page] = await Promise.all([
    getTranslations("skills"),
    backend.skills({ q, type, sort, cursor }).catch(() => ({ items: [], nextCursor: null })),
  ]);

  return (
    <section className="wrap py-10 md:py-16">
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <p className="text-ink-muted mt-2 max-w-[60ch]">{t("intro")}</p>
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
        {page.items.length ? (
          <SkillList items={page.items} />
        ) : (
          <p className="brush text-ink-muted py-10 text-[28px]">{t("empty")}</p>
        )}
      </div>
      {page.nextCursor ? (
        <Link
          href={{
            pathname: "/skills",
            query: {
              ...(q ? { q } : {}),
              ...(type ? { type } : {}),
              ...(sort ? { sort } : {}),
              cursor: page.nextCursor,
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
