import { describe, expect, it } from "vitest";
import { vnWeek } from "./week";

describe("vnWeek", () => {
  it("counts the ISO week in Vietnam time", () => {
    // Sunday 6 Dec 2026, 18:00 UTC is already Monday 7 Dec in Hà Nội → week 50.
    expect(vnWeek(new Date("2026-12-06T18:00:00Z")).week).toBe(50);
    expect(vnWeek(new Date("2026-12-06T16:00:00Z")).week).toBe(49);
  });
  it("gives Monday to Sunday", () => {
    const { monday, sunday } = vnWeek(new Date("2026-12-04T12:00:00Z"));
    expect(monday.toISOString().slice(0, 10)).toBe("2026-11-30");
    expect(sunday.toISOString().slice(0, 10)).toBe("2026-12-06");
  });
});
