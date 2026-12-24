import { BellIcon, buttonClass, CreditIcon, Lockup, PlusIcon } from "@montakun/ui";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import type { Viewer } from "@/server/api-types";
import { getHealth } from "@/server/backend";
import { AccountMenu } from "./account-menu";
import { HeaderNav } from "./header-nav";
import { HeaderSearch } from "./header-search";
import { LanguageSwitch } from "./language-switch";
import { SiteMenu } from "./site-menu";
import { promptNumber } from "@/lib/format";

/**
 * Seal logo + "montakun / PROMPTS" and the three sections on the left; on the right search,
 * then for the signed-in owner only notifications, the Credit count (four-point star) and the
 * account menu (profile, settings, moderation, language, sign out), then "Share your prompt".
 * Below lg the sections and the account menu fold into one Menu button (SiteMenu).
 */
export async function SiteHeader({
  viewer,
  latestSerial,
}: {
  viewer: Viewer | null;
  latestSerial: number;
}) {
  const [t, tc, format, health] = await Promise.all([
    getTranslations("nav"),
    getTranslations("credit"),
    getFormatter(),
    viewer ? getHealth() : null,
  ]);
  const unread = viewer?.unreadNotifications ?? 0;
  const items = [
    { href: "/", label: t("explore") },
    { href: "/leaderboard", label: t("leaderboard") },
    { href: "/skills", label: t("skills") },
    { href: "/blog", label: t("blog") },
  ];
  const credit = viewer ? format.number(viewer.credit.available) : "";
  const authMode = health?.auth ?? "supabase";
  return (
    <header
      data-ledge="header"
      className="border-rule sticky top-0 z-20 border-b bg-[color-mix(in_srgb,var(--color-paper)_94%,transparent)]"
    >
      <div className="wrap flex h-[60px] items-center gap-2 md:h-[72px] lg:gap-7">
        <Link href="/" aria-label={t("home")} className="shrink-0 no-underline">
          <Lockup
            product="PROMPTS"
            serial={t("latest", { serial: promptNumber(latestSerial) })}
            compact
          />
        </Link>
        <HeaderNav label={t("main")} items={items} />
        <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:gap-3">
          <HeaderSearch latestSerial={latestSerial} />
          {viewer ? (
            <>
              <Link
                href="/notifications"
                className="hover:bg-paper-deep relative grid h-10 w-10 place-items-center"
                aria-label={
                  unread ? t("notificationsUnread", { count: unread }) : t("notifications")
                }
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
              <Link
                href="/me/credits"
                data-credit
                aria-label={t("creditLink", { count: viewer.credit.available })}
                title={tc("stampTitle")}
                className="border-ink bg-paper-raised text-ink hidden h-[34px] items-center gap-1.5 border pr-3 pl-[9px] font-mono text-[15px] font-bold no-underline sm:inline-flex"
              >
                <CreditIcon className="text-tem" />
                {credit}
              </Link>
              <div className="hidden lg:block">
                <AccountMenu
                  handle={viewer.handle}
                  displayName={viewer.displayName}
                  avatarUrl={viewer.avatarUrl}
                  credit={credit}
                  admin={viewer.role === "admin"}
                  authMode={authMode}
                />
              </div>
            </>
          ) : (
            <>
              <Suspense>
                <LanguageSwitch className="hidden items-center gap-1.5 text-sm whitespace-nowrap xl:flex" />
              </Suspense>
              <Link
                href="/sign-in"
                className="hidden px-2 text-sm font-medium whitespace-nowrap underline-offset-4 hover:underline sm:inline"
              >
                {t("signIn")}
              </Link>
            </>
          )}
          <Link
            href="/post"
            data-tour="post"
            className={buttonClass("son", "hidden shrink-0 px-3 md:inline-flex xl:px-[18px]")}
            aria-label={t("post")}
          >
            <PlusIcon />
            <span className="hidden xl:inline">{t("post")}</span>
          </Link>
          <SiteMenu
            items={items}
            authMode={authMode}
            viewer={
              viewer
                ? {
                    handle: viewer.handle,
                    displayName: viewer.displayName,
                    avatarUrl: viewer.avatarUrl,
                    credit,
                    admin: viewer.role === "admin",
                  }
                : null
            }
          />
        </div>
      </div>
    </header>
  );
}
