"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

/** Link to /feedback that remembers the page it was clicked on. */
export function FeedbackLink({ className }: { className?: string }) {
  const t = useTranslations("feedback");
  const locale = useLocale();
  const pathname = usePathname();
  const from = pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
  return (
    <Link
      href={pathname === "/feedback" ? "/feedback" : { pathname: "/feedback", query: { from } }}
      className={className}
    >
      {t("link")}
    </Link>
  );
}
