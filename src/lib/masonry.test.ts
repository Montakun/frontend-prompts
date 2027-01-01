import { describe, expect, it } from "vitest";
import {
  cardRatio,
  PURPOSE_RATIO,
  TEXT_RATIO,
  aspectFor,
  assignColumns,
  BREAKPOINTS,
  columnWidth,
  estimateHeight,
  gridFor,
  layoutMasonry,
  phoneColumns,
  mediaRatio,
  RATIO_FALLBACK,
  RATIO_MAX,
  RATIO_MIN,
} from "./masonry";

describe("masonry: media ratio", () => {
  it("keeps the media's height/width ratio", () => {
    expect(mediaRatio({ width: 720, height: 893 })).toBeCloseTo(893 / 720);
    expect(mediaRatio({ width: 720, height: 401 })).toBeCloseTo(401 / 720);
  });
  it("falls back to 4:5 when the API gives no usable size", () => {
    expect(mediaRatio({ width: 0, height: 0 })).toBe(RATIO_FALLBACK);
    expect(mediaRatio({ width: -1, height: 5 })).toBe(RATIO_FALLBACK);
    expect(mediaRatio({ width: Number.NaN, height: 5 })).toBe(RATIO_FALLBACK);
    expect(mediaRatio(undefined)).toBe(RATIO_FALLBACK);
    expect(mediaRatio(null)).toBe(RATIO_FALLBACK);
  });
  it("clamps panoramas and very tall strips", () => {
    expect(mediaRatio({ width: 4000, height: 500 })).toBe(RATIO_MIN);
    expect(mediaRatio({ width: 100, height: 1000 })).toBe(RATIO_MAX);
  });
  it("writes a CSS aspect-ratio", () => {
    expect(aspectFor(1.25)).toBe("1000 / 1250");
    expect(aspectFor(9 / 16)).toBe("1000 / 563");
    expect(mediaRatio({ width: 1920, height: 1080 })).toBeCloseTo(9 / 16);
  });
});

describe("masonry: responsive columns", () => {
  it("goes from 2 columns on a phone to 6 on a wide screen", () => {
    expect(gridFor(343)).toEqual({ columns: 2, gap: 12 });
    expect(gridFor(600)).toEqual({ columns: 3, gap: 16 });
    expect(gridFor(880)).toEqual({ columns: 4, gap: 20 });
    expect(gridFor(1248)).toEqual({ columns: 5, gap: 20 });
    expect(gridFor(1600)).toEqual({ columns: 6, gap: 20 });
    expect(gridFor(0).columns).toBe(2);
  });
  it("lists breakpoints from widest to narrowest, ending at 0", () => {
    const widths = BREAKPOINTS.map((b) => b.minWidth);
    expect([...widths].sort((a, b) => b - a)).toEqual(widths);
    expect(widths.at(-1)).toBe(0);
  });
  it("splits the width into equal columns and even gutters", () => {
    expect(columnWidth(1248, 5, 20)).toBeCloseTo(233.6);
    expect(columnWidth(343, 2, 12)).toBeCloseTo(165.5);
    expect(columnWidth(10, 5, 20)).toBe(0);
  });
});

describe("masonry: placement", () => {
  it("fills the first row left to right", () => {
    expect(assignColumns([300, 200, 400, 250], 4)).toEqual([0, 1, 2, 3]);
  });
  it("puts each next card in the shortest column, leftmost on ties", () => {
    // heights after row 1: [300, 200, 400] → 4th goes to col 1 (200) → [300, 450, 400]
    // → 5th to col 0 (300) → [600, 450, 400] → 6th to col 2.
    expect(assignColumns([300, 200, 400, 250, 300, 100], 3)).toEqual([0, 1, 2, 1, 0, 2]);
    expect(assignColumns([100, 100, 100, 100], 2)).toEqual([0, 1, 0, 1]);
  });
  it("never moves placed cards when a page is appended (prefix-stable)", () => {
    const first = [320, 180, 260, 410, 220, 300];
    const more = [150, 500, 240, 330];
    const a = assignColumns(first, 4);
    const b = assignColumns([...first, ...more], 4);
    expect(b.slice(0, first.length)).toEqual(a);
  });
  it("treats a bad column count as one column", () => {
    expect(assignColumns([1, 2, 3], 0)).toEqual([0, 0, 0]);
  });

  it("positions cards with even gutters and sizes the container to the tallest column", () => {
    const l = layoutMasonry([100, 50, 80, 40], { width: 220, columns: 2, gap: 20 });
    expect(l.columnWidth).toBe(100);
    expect(l.positions).toEqual([
      { x: 0, y: 0, column: 0 },
      { x: 120, y: 0, column: 1 },
      { x: 120, y: 70, column: 1 },
      { x: 0, y: 120, column: 0 },
    ]);
    // col 0: 100 + 20 + 40 = 160; col 1: 50 + 20 + 80 = 150
    expect(l.height).toBe(160);
  });
  it("keeps the shortest-column rule when the gutters differ in count", () => {
    // Many short cards in one column add up their gutters too.
    // Without gutters column 1 (3 × 30 = 90) would still look shorter than column 0 (100).
    const l = layoutMasonry([100, 30, 30, 30, 30], { width: 220, columns: 2, gap: 20 });
    expect(l.positions.map((p) => p.column)).toEqual([0, 1, 1, 1, 0]);
  });
  it("lays out nothing as an empty container", () => {
    expect(layoutMasonry([], { width: 800, columns: 4, gap: 20 }).height).toBe(0);
  });
  it("estimates a card from its ratio plus the text block", () => {
    expect(estimateHeight(1.25, 200, 100)).toBe(350);
    expect(estimateHeight(1, 200)).toBeGreaterThan(200);
  });
});

describe("cardRatio", () => {
  it("expects a lower box when a text-only card says what it is for", () => {
    expect(cardRatio({ media: { src: "" }, excerpt: "x" })).toBe(TEXT_RATIO);
    expect(cardRatio({ media: { src: "" }, excerpt: "x", purpose: { vi: "y" } })).toBe(
      PURPOSE_RATIO,
    );
    expect(cardRatio({ media: { src: "a", width: 1, height: 1 }, purpose: { vi: "y" } })).toBe(1);
  });
});

describe("phoneColumns", () => {
  it("puts a card in the shorter of two columns, as the script will", () => {
    // 464, 194, 194 and 194 px high: two short cards fit next to the tall one, then it is even.
    const [tall, short] = [{ ratio: 2 }, { ratio: 0.5 }];
    expect(phoneColumns([tall, short, short, short, short])).toEqual([0, 1, 1, 1, 0]);
    expect(phoneColumns([])).toEqual([]);
  });
});
