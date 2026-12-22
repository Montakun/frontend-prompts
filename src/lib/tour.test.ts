import { describe, expect, it } from "vitest";
import { flightPath, placeTour, type Box, type Size } from "./tour";

const moc = { w: 104, h: 122 };
const bubble = { w: 340, h: 190 };
const phoneMoc = { w: 76, h: 89 };
const desktop = { w: 1280, h: 800 };
const phone = { w: 390, h: 800 };

const inside = (view: Size, at: { x: number; y: number }, size: Size) =>
  at.x >= 0 && at.y >= 0 && at.x + size.w <= view.w && at.y + size.h <= view.h;
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("placeTour", () => {
  const targets: Record<string, [Size, Box]> = {
    "header search": [desktop, { x: 700, y: 16, w: 240, h: 40 }],
    "button at the right edge": [desktop, { x: 1100, y: 16, w: 170, h: 44 }],
    "card on the left": [desktop, { x: 40, y: 110, w: 280, h: 420 }],
    "card on the right": [desktop, { x: 960, y: 110, w: 280, h: 420 }],
    "phone menu": [phone, { x: 340, y: 10, w: 40, h: 40 }],
    "phone tab bar": [phone, { x: 156, y: 732, w: 78, h: 68 }],
  };
  for (const [name, [view, target]] of Object.entries(targets))
    it(`keeps the pair on screen and off the target: ${name}`, () => {
      const stacked = view.w < 768;
      const m = stacked ? phoneMoc : moc;
      const p = placeTour(view, target, m, bubble, stacked);
      expect(inside(view, p.moc, m)).toBe(true);
      expect(inside(view, p.bubble, bubble)).toBe(true);
      expect(overlap({ ...p.moc, ...m }, target)).toBe(false);
      expect(overlap({ ...p.bubble, ...bubble }, target)).toBe(false);
      expect(overlap({ ...p.moc, ...m }, { ...p.bubble, ...bubble })).toBe(false);
    });

  it("points at the target", () => {
    const at = (t: Box) => placeTour(desktop, t, moc, bubble, false).points;
    expect(at({ x: 40, y: 110, w: 280, h: 420 }).left).toBe(true);
    expect(at({ x: 960, y: 110, w: 280, h: 420 }).left).toBe(false);
    expect(at({ x: 700, y: 16, w: 240, h: 40 }).up).toBe(true);
    // Straight above him: the hand away from the bubble.
    expect(at({ x: 700, y: 16, w: 240, h: 40 }).left).toBe(true);
    expect(at({ x: 1100, y: 16, w: 170, h: 44 }).left).toBe(false);
    const tab = { x: 156, y: 732, w: 78, h: 68 };
    expect(placeTour(phone, tab, phoneMoc, bubble, true).points.up).toBe(false);
  });

  it("stays on screen when the target fills it", () => {
    const p = placeTour(phone, { x: 0, y: 60, w: 390, h: 740 }, phoneMoc, bubble, true);
    expect(inside(phone, p.moc, phoneMoc)).toBe(true);
    expect(inside(phone, p.bubble, bubble)).toBe(true);
  });
});

describe("flightPath", () => {
  it("starts and ends where asked and does not move for nothing", () => {
    const { frames, duration } = flightPath({ x: 0, y: 500 }, { x: 600, y: 100 });
    expect(frames[0]?.translate).toBe("0px 500px");
    expect(frames.at(-1)?.translate).toMatch(/^600px (100|99\.9+|100\.0+\d*)px$/);
    expect(duration).toBeGreaterThan(400);
    expect(flightPath({ x: 5, y: 5 }, { x: 5, y: 5 }).duration).toBe(0);
  });
});
