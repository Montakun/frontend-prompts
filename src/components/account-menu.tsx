"use client";

import { Avatar, ChevronIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { usePopover } from "@/lib/use-popover";
import { AccountLinks } from "./account-links";
import { FestiveToggle } from "./festive/festive-toggle";
import { LanguageSwitch } from "./language-switch";
import { SignOutButton } from "./sign-out-button";

/**
 * Account button (square avatar + chevron) that opens a menu: profile, Credit, settings,
 * moderation (admins), language, sign out. Owner-only, so the Credit count may appear here.
 */
export function AccountMenu({
  handle,
  displayName,
  avatarUrl,
  credit,
  admin,
  authMode,
}: {
  handle: string;
  displayName: string;
  avatarUrl?: string;
  /** Already locale-formatted. */
  credit: string;
  admin?: boolean;
  authMode: "dev" | "supabase";
}) {
  const t = useTranslations("nav");
  const menuId = useId();
  const { open, setOpen, root, button } = usePopover();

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
        className="group border-rule bg-paper-raised hover:border-ink aria-expanded:border-ink flex h-10 items-center gap-1.5 border pr-2 pl-[4px]"
      >
        <Avatar name={displayName} src={avatarUrl} size={30} />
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
          <div className="text-[15px]">
            <AccountLinks
              handle={handle}
              credit={credit}
              admin={admin}
              itemClass="hover:bg-paper-deep flex min-h-11 items-center gap-2.5 px-2.5 no-underline"
            />
          </div>
          <div className="border-rule mt-1 border-t">
            <LanguageSwitch className="flex min-h-11 items-center gap-1.5 px-2.5 text-sm whitespace-nowrap" />
            <FestiveToggle className="hover:bg-paper-deep flex min-h-11 w-full cursor-pointer items-center px-2.5 text-left text-sm" />
          </div>
          <div className="border-rule border-t px-1 pt-2 pb-1">
            <SignOutButton mode={authMode} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
