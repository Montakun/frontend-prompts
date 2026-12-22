"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { LANG_CHOICE_KEY } from "@/i18n/routing";
import { rememberLanguage } from "./language-switch";

/**
 * Never an automatic redirect: a Vietnamese browser on /en with no saved choice
 * gets a thin offer "Xem bằng Tiếng Việt? · Có / Không" (DESIGN.md §0).
 */
export function LocaleNudge() {
  const t = useTranslations("nudge");
  const locale = useLocale();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const prefersVi = (navigator.languages ?? [navigator.language]).some((l) => /^vi\b/i.test(l));
    // Reading localStorage must happen after mount; one extra render is fine here.
    setShow(locale === "en" && prefersVi && !localStorage.getItem(LANG_CHOICE_KEY));
  }, [locale]);

  if (!show) return null;
  const remember = (l: string) => {
    rememberLanguage(l);
    setShow(false);
  };
  return (
    <div className="bg-ink text-paper py-2 text-sm" lang="vi">
      <div className="wrap flex items-center gap-4">
        <span>{t("question")}</span>
        <Link
          href={search ? `${pathname}?${search}` : pathname}
          locale="vi"
          onClick={() => remember("vi")}
          className="underline underline-offset-4"
        >
          {t("yes")}
        </Link>
        <button
          type="button"
          onClick={() => remember("en")}
          className="underline underline-offset-4"
        >
          {t("no")}
        </button>
      </div>
    </div>
  );
}
