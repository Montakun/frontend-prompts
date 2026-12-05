import { defineRouting } from "next-intl/routing";

/**
 * English is the original and the default; Vietnamese is rewritten, not translated word by word.
 * URLs are always prefixed (/en/…, /vi/…). We never redirect by IP or Accept-Language:
 * a Vietnamese browser on /en sees the LocaleNudge strip instead (DESIGN.md §0).
 */
export const routing = defineRouting({
  locales: ["en", "vi"],
  defaultLocale: "en",
  localePrefix: "always",
  localeDetection: false,
  alternateLinks: true,
});

export type Locale = (typeof routing.locales)[number];
