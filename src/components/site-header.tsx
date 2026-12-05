import { buttonClass, CreditStamp, Lockup, PlusIcon, SearchIcon } from "@montaku/ui";
import { formatSerial } from "@montaku/core";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import type { Viewer } from "@/server/api-types";
import { LanguageSwitch } from "./language-switch";

export async function SiteHeader({
  viewer,
  latestSerial,
  q,
}: {
  viewer: Viewer | null;
  latestSerial: number;
  q?: string;
}) {
  const [t, tc, format] = await Promise.all([
    getTranslations("nav"),
    getTranslations("credit"),
    getFormatter(),
  ]);
  return (
    <header className="border-rule sticky top-0 z-20 border-b bg-[color-mix(in_srgb,var(--color-paper)_92%,transparent)] backdrop-blur-[6px]">
      <div className="wrap flex h-[60px] items-center gap-3 md:h-[72px] md:gap-7">
        <Link href="/" aria-label={t("home")} className="no-underline">
          <Lockup product="PROMPTS" serial={formatSerial(latestSerial)} />
        </Link>
        <nav aria-label={t("main")} className="hidden gap-5 font-medium lg:flex">
          <Link href="/" className="border-ink border-b-2 py-1.5">
            {t("explore")}
          </Link>
          <Link href="/leaderboard" className="border-b-2 border-transparent py-1.5">
            {t("leaderboard")}
          </Link>
          <Link href="/skills" className="border-b-2 border-transparent py-1.5">
            {t("skills")}
          </Link>
        </nav>
        <form
          action=""
          role="search"
          className="border-ink bg-paper-raised ml-auto hidden h-[42px] max-w-[420px] flex-1 items-center gap-2 border px-3 md:flex"
        >
          <SearchIcon className="shrink-0" />
          <label className="sr-only" htmlFor="q">
            {t("search")}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("searchPlaceholder")}
            className="placeholder:text-ink-muted min-w-0 flex-1 bg-transparent outline-none"
          />
        </form>
        <Suspense>
          <LanguageSwitch className="hidden items-center gap-1.5 text-sm whitespace-nowrap md:flex" />
        </Suspense>
        {viewer ? (
          <Link href="/me/credits" className="ml-auto md:ml-0" aria-label={tc("stampTitle")}>
            <CreditStamp amount={format.number(viewer.credit.available)} title={tc("stampTitle")} />
          </Link>
        ) : (
          <Link
            href="/sign-in"
            className="ml-auto text-sm font-medium underline-offset-4 hover:underline md:ml-0"
          >
            {t("signIn")}
          </Link>
        )}
        <Link
          href="/post"
          className={buttonClass("son", "px-3 md:px-[18px]")}
          aria-label={t("post")}
        >
          <PlusIcon />
          <span className="hidden md:inline">{t("post")}</span>
        </Link>
      </div>
    </header>
  );
}
