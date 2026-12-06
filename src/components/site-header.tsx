import {
  Avatar,
  BellIcon,
  buttonClass,
  CreditStamp,
  Lockup,
  PlusIcon,
  SearchIcon,
} from "@montaku/ui";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import type { Viewer } from "@/server/api-types";
import { HeaderNav } from "./header-nav";
import { LanguageSwitch } from "./language-switch";
import { promptNumber } from "@/lib/format";

/**
 * Seal logo + "montaku / PROMPTS", nav, search, "English · Tiếng Việt", then for the
 * signed-in owner only: notifications, the Credit stamp and the account link.
 */
export async function SiteHeader({
  viewer,
  latestSerial,
}: {
  viewer: Viewer | null;
  latestSerial: number;
}) {
  const [t, tc, format, locale] = await Promise.all([
    getTranslations("nav"),
    getTranslations("credit"),
    getFormatter(),
    getLocale(),
  ]);
  const unread = viewer?.unreadNotifications ?? 0;
  return (
    <header className="border-rule sticky top-0 z-20 border-b bg-[color-mix(in_srgb,var(--color-paper)_94%,transparent)]">
      <div className="wrap flex h-[60px] items-center gap-3 md:h-[72px] md:gap-6">
        <Link href="/" aria-label={t("home")} className="shrink-0 no-underline">
          <Lockup product="PROMPTS" serial={t("latest", { serial: promptNumber(latestSerial) })} />
        </Link>
        <HeaderNav
          label={t("main")}
          items={[
            { href: "/", label: t("explore") },
            { href: "/leaderboard", label: t("leaderboard") },
            { href: "/skills", label: t("skills") },
            ...(viewer?.role === "admin" ? [{ href: "/admin", label: t("admin") }] : []),
          ]}
        />
        <form
          action={`/${locale}/search`}
          role="search"
          className="border-ink bg-paper-raised ml-auto hidden h-[42px] max-w-[380px] min-w-0 flex-1 items-center gap-2 border px-3 md:flex"
        >
          <SearchIcon className="shrink-0" />
          <label className="sr-only" htmlFor="header-q">
            {t("search")}
          </label>
          <input
            id="header-q"
            name="q"
            type="search"
            placeholder={t("searchPlaceholder")}
            className="placeholder:text-ink-muted min-w-0 flex-1 bg-transparent outline-none"
          />
        </form>
        <Suspense>
          <LanguageSwitch className="hidden items-center gap-1.5 text-sm whitespace-nowrap xl:flex" />
        </Suspense>
        {viewer ? (
          <div className="ml-auto flex items-center gap-2 md:ml-0 md:gap-3">
            <Link
              href="/notifications"
              className="relative grid h-10 w-10 place-items-center"
              aria-label={unread ? t("notificationsUnread", { count: unread }) : t("notifications")}
            >
              <BellIcon />
              {unread ? (
                <span
                  aria-hidden
                  data-testid="unread-dot"
                  className="bg-son absolute top-2 right-2 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-paper)]"
                />
              ) : null}
            </Link>
            <Link href="/me/credits" aria-label={tc("stampTitle")} className="hidden sm:block">
              <CreditStamp
                amount={format.number(viewer.credit.available)}
                label={tc("stampLabel")}
                title={tc("stampTitle")}
              />
            </Link>
            <Link href="/me" aria-label={t("account")} className="hidden md:block">
              <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={36} />
            </Link>
          </div>
        ) : (
          <Link
            href="/sign-in"
            className="ml-auto text-sm font-medium whitespace-nowrap underline-offset-4 hover:underline md:ml-0"
          >
            {t("signIn")}
          </Link>
        )}
        <Link
          href="/post"
          className={buttonClass("son", "shrink-0 px-3 md:px-[18px]")}
          aria-label={t("post")}
        >
          <PlusIcon />
          <span className="hidden lg:inline">{t("post")}</span>
        </Link>
      </div>
    </header>
  );
}
