import { defineRouting } from "next-intl/routing";

/**
 * English is the original and the default; Vietnamese is rewritten, not translated word by word.
 * URLs are always prefixed (/en/…, /vi/…). We never redirect by IP or Accept-Language:
 * a Vietnamese browser on /en sees the LocaleNudge strip instead (DESIGN.md §0). Only a language
 * picked by hand counts when an address has none (chosenPath).
 */
export const routing = defineRouting({
  locales: ["en", "vi"],
  defaultLocale: "en",
  localePrefix: "always",
  localeDetection: false,
  alternateLinks: true,
});

/** localStorage key and cookie of the language the visitor picked by hand. */
export const LANG_CHOICE_KEY = "mtk-lang";

/** /vi address for one without a language, when the visitor picked Vietnamese before; else null. */
export function chosenPath(pathname: string, choice: string | undefined): string | null {
  if (choice !== "vi" || /^\/(en|vi)(\/|$)/.test(pathname)) return null;
  return pathname === "/" ? "/vi" : `/vi${pathname}`;
}

export type Locale = (typeof routing.locales)[number];
