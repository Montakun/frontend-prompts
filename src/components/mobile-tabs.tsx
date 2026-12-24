"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const TABS = [
  { key: "explore", href: "/" },
  { key: "search", href: "/search" },
  { key: "post", href: "/post" },
  { key: "credits", href: "/me/credits" },
  { key: "me", href: "/me" },
] as const;

/** Five-tab bar on mobile: Explore · Search · Post · Credits · Me. */
export function MobileTabs() {
  const t = useTranslations("tabs");
  const pathname = usePathname();
  return (
    <nav
      aria-label={t("label")}
      className="bg-paper-raised border-ink fixed inset-x-0 bottom-0 z-30 flex h-[68px] border-t md:hidden"
    >
      {TABS.map(({ key, href }) => {
        const active =
          href === "/"
            ? pathname === "/" || pathname.startsWith("/p/")
            : href === "/me"
              ? (pathname.startsWith("/me") && !pathname.startsWith("/me/credits")) ||
                pathname.startsWith("/u/")
              : pathname.startsWith(href);
        return (
          <Link
            key={key}
            href={href}
            data-tour={key === "post" ? "post" : undefined}
            aria-current={active ? "page" : undefined}
            // Son is never used for small text on paper (4.36:1): the active tab gets a son bar instead.
            className={`relative flex flex-1 flex-col items-center justify-center text-[11px] ${active ? "before:bg-son font-bold before:absolute before:inset-x-5 before:top-0 before:h-[3px]" : "font-medium"}`}
          >
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
