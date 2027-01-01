/**
 * Masonry maths for every card list (home feed, profile tabs, search, skill page, related).
 * Pure functions so they can be unit tested; `components/masonry.tsx` does the DOM part.
 *
 * Cards keep their media's aspect ratio and go, in feed order, into the shortest column
 * (ties: the leftmost). Placement is prefix-stable: appending a page never moves the cards
 * already on screen.
 */

/** Height / width of the card media, clamped so a panorama or a very tall strip stays readable. */
export const RATIO_MIN = 1 / 2;
export const RATIO_MAX = 2;
/** Used when the API gives no usable size (4:5, the most common result shape). */
export const RATIO_FALLBACK = 5 / 4;

/** Rough height of the text under the media (title, meta line, author row) before measuring. */
export const BODY_ESTIMATE_PX = 104;

export function mediaRatio(media?: { width?: number; height?: number } | null): number {
  const w = media?.width ?? 0;
  const h = media?.height ?? 0;
  if (!(w > 0) || !(h > 0) || !Number.isFinite(w) || !Number.isFinite(h)) return RATIO_FALLBACK;
  return Math.min(RATIO_MAX, Math.max(RATIO_MIN, h / w));
}

/** Text-only cards (app / agent prompts without media) show the prompt in a slightly wide box. */
export const TEXT_RATIO = 0.9;

/** The same box holding one line on what the prompt is for: as tall as the line needs, about this. */
export const PURPOSE_RATIO = 0.6;

/** Ratio of a card's top box: its first result, or the text box of a text-only card. */
export const cardRatio = (c: {
  media?: { src?: string; width?: number; height?: number } | null;
  excerpt?: string;
  purpose?: { en?: string; vi?: string };
}) => {
  if (c.media?.src || !c.excerpt) return mediaRatio(c.media);
  return c.purpose?.en || c.purpose?.vi ? PURPOSE_RATIO : TEXT_RATIO;
};

/** CSS aspect-ratio for a media box with the given height/width ratio. */
export const aspectFor = (ratio: number) => `1000 / ${Math.round(ratio * 1000)}`;

/**
 * Column count and gutter by container width (not viewport: the profile page and the detail
 * page have narrower containers). Mirrored by the `.masonry` container queries in globals.css,
 * which lay the server HTML out the same way before JavaScript measures anything.
 */
export const BREAKPOINTS: readonly { minWidth: number; columns: number; gap: number }[] = [
  { minWidth: 1400, columns: 6, gap: 20 },
  { minWidth: 1140, columns: 5, gap: 20 },
  { minWidth: 880, columns: 4, gap: 20 },
  { minWidth: 600, columns: 3, gap: 16 },
  { minWidth: 0, columns: 2, gap: 12 },
];

export function gridFor(width: number): { columns: number; gap: number } {
  const bp = BREAKPOINTS.find((b) => width >= b.minWidth) ?? BREAKPOINTS[BREAKPOINTS.length - 1]!;
  return { columns: bp.columns, gap: bp.gap };
}

export const columnWidth = (width: number, columns: number, gap: number) =>
  Math.max(0, (width - gap * (columns - 1)) / columns);

/** Column of each item: the shortest column so far, leftmost on ties. */
export function assignColumns(heights: readonly number[], columns: number): number[] {
  const n = Math.max(1, Math.floor(columns));
  const tops = new Array<number>(n).fill(0);
  return heights.map((h) => {
    let best = 0;
    for (let c = 1; c < n; c++) if (tops[c]! < tops[best]! - 0.5) best = c;
    tops[best]! += Math.max(0, h);
    return best;
  });
}

export interface MasonryLayout {
  /** Left / top of each item in px, in input order. */
  positions: { x: number; y: number; column: number }[];
  /** Height the container needs (tallest column, no trailing gap). */
  height: number;
  columnWidth: number;
}

/**
 * Positions for items with the given heights (px, already at `columnWidth`). The gap is added
 * between cards when choosing a column too, so a column of many short cards counts its gutters.
 */
export function layoutMasonry(
  heights: readonly number[],
  opts: { width: number; columns: number; gap: number },
): MasonryLayout {
  const columns = Math.max(1, Math.floor(opts.columns));
  const colW = columnWidth(opts.width, columns, opts.gap);
  const assign = assignColumns(
    heights.map((h) => h + opts.gap),
    columns,
  );
  const tops = new Array<number>(columns).fill(0);
  const positions = heights.map((h, i) => {
    const column = assign[i]!;
    const y = tops[column]!;
    tops[column] = y + Math.max(0, h) + opts.gap;
    return { x: column * (colW + opts.gap), y, column };
  });
  const height = Math.max(0, ...tops.map((t) => (t > 0 ? t - opts.gap : 0)));
  return { positions, height, columnWidth: colW };
}

/** Column width on a phone, as good as any for guessing which card is shorter. */
const PHONE_COLUMN_PX = 180;

/**
 * Column (0 or 1) of each card on a phone, guessed on the server from the size of its picture.
 * The style sheet floats the cards left and right by it, so they are in place before the script
 * runs: a float never starts above an earlier one, and neither does a card in the shortest column.
 */
export function phoneColumns(items: readonly { ratio: number; body?: number }[]): number[] {
  const { columns, gap } = gridFor(0);
  return assignColumns(
    items.map((it) => estimateHeight(it.ratio, PHONE_COLUMN_PX, it.body) + gap),
    columns,
  );
}

/** Height a card is expected to have before it is measured. */
export const estimateHeight = (ratio: number, colWidth: number, body = BODY_ESTIMATE_PX) =>
  ratio * colWidth + body;
