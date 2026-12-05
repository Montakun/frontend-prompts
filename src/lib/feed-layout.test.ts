import { describe, expect, it } from "vitest";
import { rowsFor, spanFor, staggerFor, ticketAspect, tiltFor } from "./feed-layout";

describe("feed layout (T-FD-01)", () => {
  it("staggers every four tickets 0 / 56 / 18 / 84 px", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(staggerFor)).toEqual([0, 56, 18, 84, 0, 56, 18, 84]);
  });
  it("tilts between -1.5° and 1.5°, stable per id, not all the same", () => {
    const ids = Array.from({ length: 200 }, (_, i) => `ticket-${i}`);
    const tilts = ids.map(tiltFor);
    for (const t of tilts) {
      expect(t).toBeGreaterThanOrEqual(-1.5);
      expect(t).toBeLessThanOrEqual(1.5);
    }
    expect(new Set(tilts).size).toBeGreaterThan(10);
    expect(tiltFor("abc")).toBe(tiltFor("abc"));
  });
  it("spans 3 columns narrow, 6 wide", () => {
    expect(spanFor(false)).toBe(3);
    expect(spanFor(true)).toBe(6);
  });
  it("reserves the exact media ratio, 16:9 for wide tickets", () => {
    expect(ticketAspect({ width: 832, height: 1216 }, false)).toBe("832 / 1216");
    expect(ticketAspect({ width: 0, height: 0 }, false)).toBe("4 / 5");
    expect(ticketAspect({ width: 832, height: 1216 }, true)).toBe("16 / 9");
  });
  it("counts rows on the 12-column grid", () => {
    expect(rowsFor([3, 3, 3, 3])).toBe(1);
    expect(rowsFor([3, 6, 3, 3])).toBe(2);
    expect(rowsFor([])).toBe(0);
  });
});
