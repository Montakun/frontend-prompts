"use client";

import { Avatar, buttonClass, MenuIcon, CloseIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useEffect, useId } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { usePopover } from "@/lib/use-popover";
import { AccountLinks } from "./account-links";
import { FestiveToggle } from "./festive/festive-toggle";
import { LanguageSwitch } from "./language-switch";
import { SignOutButton } from "./sign-out-button";

type MenuViewer = {
  handle: string;
  displayName: string;
  avatarUrl?: string;
  /** Already locale-formatted. */
  credit: string;
  admin: boolean;
};

/**
 * Below lg the header has no room for the nav or the account menu, so one "Menu" button
 * opens a panel under the header with all of it: sections, account, language, sign in/out.
 */
export function SiteMenu({
  items,
  viewer,
  authMode,
}: {
  items: { href: string; label: string }[];
  viewer: MenuViewer | null;
  authMode: "dev" | "supabase";
}) {
  const t = useTranslations("nav");
  const panelId = useId();
  const pathname = usePathname();
  const { open, setOpen, root, button } = usePopover();

  // The panel covers the page; stop the page scrolling under it.
  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open]);

  const current = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/p/") : pathname.startsWith(href);
  const row = "hover:bg-paper-deep flex min-h-12 items-center gap-2.5 px-1 no-underline";

  return (
    <div ref={root} className="lg:hidden">
      <button
        ref={button}
        data-tour="menu"
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t("menu")}
        onClick={() => setOpen((o) => !o)}
        className={
          viewer
            ? "border-rule bg-paper-raised aria-expanded:border-ink flex h-10 items-center gap-1 border pr-1.5 pl-[4px]"
            : "hover:bg-paper-deep aria-expanded:bg-paper-deep grid h-10 w-10 place-items-center"
        }
      >
        {viewer ? <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={30} /> : null}
        {open ? <CloseIcon size={20} /> : <MenuIcon />}
      </button>
      {open ? (
        <>
          <div
            aria-hidden
            className="bg-ink/25 fixed inset-x-0 top-[60px] bottom-0 md:top-[72px]"
            onClick={() => setOpen(false)}
          />
          <div
            id={panelId}
            className="border-ink bg-paper-raised absolute inset-x-0 top-full max-h-[calc(100dvh-60px)] overflow-y-auto border-b md:max-h-[calc(100dvh-72px)]"
          >
            <div className="wrap flex flex-col pt-2 pb-5">
              {viewer ? (
                <Link
                  href={`/u/${viewer.handle}`}
                  className="border-rule flex items-center gap-3 border-b py-3 no-underline"
                >
                  <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={44} />
                  <span className="min-w-0">
                    <b className="block truncate">{viewer.displayName}</b>
                    <span className="text-ink-muted block truncate font-mono text-[13px]">
                      @{viewer.handle}
                    </span>
                  </span>
                </Link>
              ) : null}
              <nav aria-label={t("main")} className="border-rule flex flex-col border-b py-2">
                {items.map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    aria-current={current(i.href) ? "page" : undefined}
                    className={`${row} font-display text-[22px] tracking-[-0.01em] aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[6px]`}
                  >
                    {i.label}
                  </Link>
                ))}
              </nav>
              {viewer ? (
                <div className="border-rule border-b py-2 text-[16px]">
                  <AccountLinks
                    handle={viewer.handle}
                    credit={viewer.credit}
                    admin={viewer.admin}
                    itemClass={row}
                  />
                </div>
              ) : null}
              <LanguageSwitch className="flex min-h-12 items-center gap-1.5 px-1 text-[15px] whitespace-nowrap" />
              <FestiveToggle className="hover:bg-paper-deep flex min-h-12 cursor-pointer items-center px-1 text-left text-[15px]" />
              <div className="mt-2 flex flex-wrap gap-3">
                {viewer ? (
                  <SignOutButton mode={authMode} />
                ) : (
                  <Link href="/sign-in" className={buttonClass("son")}>
                    {t("signIn")}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
