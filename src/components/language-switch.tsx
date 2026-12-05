"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export const LANG_CHOICE_KEY = "mtk-lang";
const NAMES = { en: "English", vi: "Tiếng Việt" } as const;

/** "English · Tiếng Việt", no flags, no EN/VI (DESIGN.md §0). Remembers an explicit choice. */
export function LanguageSwitch({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const href = search ? `${pathname}?${search}` : pathname;

  return (
    <div role="group" aria-label={t("language")} className={className}>
      {routing.locales.map((l, i) => (
        <span key={l} className="inline-flex items-center gap-1.5">
          {i > 0 ? (
            <span aria-hidden className="text-ink-muted">
              ·
            </span>
          ) : null}
          <Link
            href={href}
            locale={l}
            lang={l}
            hrefLang={l}
            aria-current={l === locale ? "true" : undefined}
            onClick={() => localStorage.setItem(LANG_CHOICE_KEY, l)}
            className={
              l === locale
                ? "text-ink font-semibold underline underline-offset-4"
                : "text-ink-muted hover:text-ink"
            }
          >
            {NAMES[l]}
          </Link>
        </span>
      ))}
    </div>
  );
}
