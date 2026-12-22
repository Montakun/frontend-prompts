import { describe, expect, it } from "vitest";
import { festiveOn, vnDay } from "./calendar";

describe("festiveOn", () => {
  it("runs Christmas from 18 to 26 December, every year", () => {
    expect(festiveOn(new Date("2026-12-24T05:00:00Z"))).toBe("noel");
    expect(festiveOn(new Date("2031-12-18T05:00:00Z"))).toBe("noel");
    expect(festiveOn(new Date("2026-12-22T05:00:00Z"))).toBe("noel");
    expect(festiveOn(new Date("2027-07-01T05:00:00Z"))).toBeNull();
  });
  it("starts and stops at midnight in Vietnam, not UTC", () => {
    expect(festiveOn(new Date("2026-12-17T16:59:59Z"))).toBeNull();
    expect(festiveOn(new Date("2026-12-17T17:00:00Z"))).toBe("noel");
    expect(festiveOn(new Date("2026-12-26T16:59:59Z"))).toBe("noel");
    expect(festiveOn(new Date("2026-12-26T17:00:00Z"))).toBeNull();
    expect(vnDay(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-01");
  });
});
