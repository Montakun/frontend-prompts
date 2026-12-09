"use client";

import { Avatar, ChevronIcon, CreditIcon } from "@montaku/ui";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageSwitch } from "./language-switch";
import { SignOutButton } from "./sign-out-button";

/**
 * Account button (square avatar + chevron) that opens a menu: profile, Credit,
 * settings, language, sign out. Owner-only, so the Credit count may appear here.
 */
export function AccountMenu({
  handle,
  displayName,
  avatarUrl,
  credit,
  authMode,
}: {
  handle: string;
  displayName: string;
  avatarUrl?: string;
  /** Already locale-formatted. */
  credit: string;
  authMode: "dev" | "supabase";
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const pathname = usePathname();

  // Close on navigation.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "hover:bg-paper-deep flex min-h-11 items-center gap-2.5 px-2.5 no-underline";

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("accountMenu")}
        onClick={() => setOpen((o) => !o)}
        className="group border-rule bg-paper-raised hover:border-ink aria-expanded:border-ink flex h-[42px] items-center gap-1.5 border pr-2 pl-[5px]"
      >
        <Avatar name={displayName} src={avatarUrl} size={32} />
        <ChevronIcon
          dir="down"
          size={16}
          className="transition-[rotate] duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-aria-expanded:rotate-180 motion-reduce:transition-none"
        />
      </button>
      {open ? (
        <div
          id={menuId}
          className="bg-paper-raised border-ink absolute top-[calc(100%+8px)] right-0 z-30 w-[280px] border p-1.5 shadow-[6px_6px_0_var(--color-paper-deep)]"
        >
          <div className="border-rule mb-1 flex items-center gap-2.5 border-b p-2.5">
            <Avatar name={displayName} src={avatarUrl} size={40} />
            <span className="min-w-0">
              <b className="block truncate text-[15px]">{displayName}</b>
              <span className="text-ink-muted block truncate font-mono text-[13px]">@{handle}</span>
            </span>
          </div>
          <nav aria-label={t("account")} className="flex flex-col text-[15px]">
            <Link href={`/u/${handle}`} className={item}>
              {t("profile")}
            </Link>
            <Link href="/me/credits" className={item}>
              {t("credit")}
              <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-sm font-bold">
                <CreditIcon size={16} className="text-tem" />
                {credit}
              </span>
            </Link>
            <Link href="/me/settings" className={item}>
              {t("settings")}
            </Link>
          </nav>
          <LanguageSwitch className="flex min-h-11 items-center gap-1.5 px-2.5 text-sm whitespace-nowrap" />
          <div className="border-rule mt-1 border-t px-1 pt-2 pb-1">
            <SignOutButton mode={authMode} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
