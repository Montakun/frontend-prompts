/**
 * Feed layout maths (SRS feature 5, DESIGN.md §5): 12 columns, narrow ticket = 3, wide = 6,
 * stagger every four tickets 0 / 56 / 18 / 84 px, tilt between -1.5° and 1.5° on desktop.
 */
export const STAGGER_PX = [0, 56, 18, 84] as const;
export const COLUMNS = 12;
export const SPAN = { narrow: 3, wide: 6 } as const;
export const MAX_TILT = 1.5;

export const staggerFor = (index: number) => STAGGER_PX[((index % 4) + 4) % 4]!;

/** Stable tilt from the ticket id, so a ticket keeps its angle across pages and reloads. */
export function tiltFor(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // 31 steps between -1.5 and 1.5 (0.1° apart).
  const step = (h >>> 0) % 31;
  return Math.round((step / 30) * 2 * MAX_TILT * 10 - MAX_TILT * 10) / 10;
}

/** Aspect ratio the placeholder reserves, so the image never shifts the grid (CLS < 0.05). */
export function ticketAspect(media: { width: number; height: number }, wide: boolean): string {
  if (wide) return "16 / 9";
  const w = media.width > 0 ? media.width : 4;
  const h = media.height > 0 ? media.height : 5;
  return `${w} / ${h}`;
}

/**
 * Wide tickets only when the result is landscape; a wide slot needs two narrow columns
 * free in the row, so packing is left to CSS grid (dense is off to keep reading order).
 */
export const spanFor = (wide: boolean) => (wide ? SPAN.wide : SPAN.narrow);

/** Rows a page of tickets fills on desktop, for sizing the skeleton. */
export function rowsFor(spans: number[]): number {
  let rows = 0;
  let used = COLUMNS;
  for (const s of spans) {
    if (used + s > COLUMNS) {
      rows++;
      used = 0;
    }
    used += s;
  }
  return rows;
}
