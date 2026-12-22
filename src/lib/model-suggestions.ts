import { MODEL_SUGGESTIONS, type ModelGroup, type ModelSuggestion } from "@/data/models";

/** Pure filtering for the Model combobox (share-prompt form, step 2). */

export type SuggestionGroupKey = "used" | ModelGroup;

export interface ModelOption {
  value: string;
  vendor?: string;
  /** Prompts on Montakun that name this model (only for the "used" group). */
  count?: number;
}

export interface SuggestionGroup {
  key: SuggestionGroupKey;
  options: ModelOption[];
}

const GROUP_ORDER: ModelGroup[] = ["image", "video", "llm", "agent"];

/** "Flux.2 Pro" → "flux2pro"; accents dropped so "phở"-style input still matches. */
export function compact(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[\s.\-_/+:]+/g, "");
}

/** Every word of the query appears in the name or vendor (ignoring spaces, dots and dashes). */
export function matches(query: string, ...fields: (string | undefined)[]): boolean {
  const words = query.trim().split(/\s+/).map(compact).filter(Boolean);
  if (!words.length) return true;
  const hay = fields.filter(Boolean).map((f) => compact(f!));
  return words.every((w) => hay.some((h) => h.includes(w)));
}

/** Names starting with the query come first; otherwise the curated order is kept. */
function rank<T extends { value: string }>(query: string, items: T[]): T[] {
  const q = compact(query);
  if (!q) return items;
  return items
    .map((item, i) => ({ item, i, starts: compact(item.value).startsWith(q) ? 0 : 1 }))
    .sort((a, b) => a.starts - b.starts || a.i - b.i)
    .map((x) => x.item);
}

export function modelSuggestionGroups(
  query: string,
  used: { model: string; count: number }[],
  curated: readonly ModelSuggestion[] = MODEL_SUGGESTIONS,
  { perGroup = 6, usedMax = 6 }: { perGroup?: number; usedMax?: number } = {},
): SuggestionGroup[] {
  const usedOptions = rank(
    query,
    [...used]
      .filter((u) => u.model.trim() && matches(query, u.model))
      .sort((a, b) => b.count - a.count)
      .map((u) => ({ value: u.model.trim(), count: u.count })),
  ).slice(0, usedMax);
  const shown = new Set(usedOptions.map((o) => compact(o.value)));

  const groups: SuggestionGroup[] = usedOptions.length
    ? [{ key: "used", options: usedOptions }]
    : [];
  for (const key of GROUP_ORDER) {
    const options = rank(
      query,
      curated
        .filter((m) => m.group === key && !shown.has(compact(m.name)))
        .filter((m) => matches(query, m.name, m.vendor))
        .map((m) => ({ value: m.name, vendor: m.vendor })),
    ).slice(0, perGroup);
    if (options.length) groups.push({ key, options });
  }
  return groups;
}

/** True when the typed text is already one of the options (no "Use “…”" row needed). */
export function isListed(query: string, groups: SuggestionGroup[]): boolean {
  const q = compact(query);
  return groups.some((g) => g.options.some((o) => compact(o.value) === q));
}
