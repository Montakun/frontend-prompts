import type { PromptCard } from "@/server/api-types";

/** Title in the reader's language when the author or a translator gave one; else the original. */
export const localTitle = (p: Pick<PromptCard, "title" | "titleTranslations">, locale: string) =>
  p.titleTranslations[locale as "en" | "vi"] ?? p.title;

/** "veo 3.1 lite · 9:16 · 8 sec" / "claude · system prompt". */
export function specLine(
  p: Pick<PromptCard, "model" | "spec">,
  seconds: (n: number) => string,
): string {
  const parts = [p.model];
  if (p.spec.aspect) parts.push(p.spec.aspect);
  if (p.spec.seconds) parts.push(seconds(p.spec.seconds));
  if (p.spec.label) parts.push(p.spec.label);
  return parts.join(" · ");
}

export const TILTS = [-1.2, 0.8, -0.4, 1.4, -0.9, 0.3, 1.1, -1.5, 0.6, -0.2];
