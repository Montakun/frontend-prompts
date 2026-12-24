import type { PromptLang } from "@montakun/core";
import type { Card } from "@/server/api-types";

/** Title in the reader's language when the author or a translator gave one; else the original. */
export const localTitle = (p: Pick<Card, "title" | "titleTranslations">, locale: string) =>
  p.titleTranslations?.[locale as "en" | "vi"] ?? p.title;

/** What it is for, in the reader's language when there is one; `lang` is the language it is in. */
export function purposeLine(
  p: Pick<Card, "purpose">,
  locale: string,
): { text: string; lang: PromptLang } | null {
  const here = locale === "vi" ? "vi" : "en";
  for (const lang of [here, here === "vi" ? "en" : "vi"] as const) {
    const text = p.purpose?.[lang]?.trim();
    if (text) return { text, lang };
  }
  return null;
}

/** "veo 3.1 lite · 9:16 · 8 sec" / "claude · system prompt". */
export function specLine(p: Pick<Card, "model" | "spec">, seconds: (n: number) => string): string {
  const parts = [p.model];
  if (p.spec?.aspect) parts.push(p.spec.aspect);
  if (p.spec?.seconds) parts.push(seconds(p.spec.seconds));
  if (p.spec?.label) parts.push(p.spec.label);
  return parts.join(" · ");
}

/**
 * next/image optimises files this site serves (/seed/…); anything else (R2, the backend's
 * local storage under /api/uploads) is shown as is, so no remotePatterns guesswork is needed.
 */
export const optimizable = (src: string) => src.startsWith("/") && !src.startsWith("/api/");

/** Message key for a license id ("cc-by-4.0" → "cc_by_4_0"; next-intl keys cannot hold dots). */
export const licenseKey = (l: string) =>
  (l === "cc0" || l === "custom" ? l : "cc_by_4_0") as "cc0" | "custom" | "cc_by_4_0";
