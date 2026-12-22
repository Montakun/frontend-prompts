import { describe, expect, it } from "vitest";
import { APPROVED, FESTIVE_IDS, festiveOn, nextDayOf, vnDay, yearOf } from "./calendar";

const noon = (day: string) => new Date(`${day}T05:00:00Z`);
/** As if every effect were approved. */
const on = (day: string) => festiveOn(noon(day), FESTIVE_IDS);

describe("festiveOn", () => {
  it("runs Christmas from 18 to 26 December, every year", () => {
    expect(festiveOn(noon("2026-12-24"))).toBe("noel");
    expect(festiveOn(noon("2031-12-18"))).toBe("noel");
    expect(festiveOn(noon("2026-12-22"))).toBe("noel");
    expect(festiveOn(noon("2027-07-01"))).toBeNull();
  });
  it("starts and stops at midnight in Vietnam, not UTC", () => {
    expect(festiveOn(new Date("2026-12-17T16:59:59Z"))).toBeNull();
    expect(festiveOn(new Date("2026-12-17T17:00:00Z"))).toBe("noel");
    expect(festiveOn(new Date("2026-12-26T16:59:59Z"))).toBe("noel");
    expect(festiveOn(new Date("2026-12-26T17:00:00Z"))).toBeNull();
    expect(vnDay(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-01");
  });
  it("shows nothing that Phúc has not approved", () => {
    for (let day = Date.parse("2027-01-01"); day < Date.parse("2028-01-01"); day += 86_400_000) {
      const id = festiveOn(new Date(day));
      expect(id === null || APPROVED.includes(id)).toBe(true);
    }
  });
  it.each([
    ["nammoi", "2026-12-31", "2027-01-02"],
    ["tao", "2027-01-29", "2027-01-30"],
    ["tet", "2027-02-04", "2027-02-12"],
    ["xuan", "2027-02-13", "2027-02-19"],
    ["phunu", "2027-03-06", "2027-03-08"],
    ["gioto", "2027-04-15", "2027-04-16"],
    ["thongnhat", "2027-04-29", "2027-05-01"],
    ["ha", "2027-05-06", "2027-05-12"],
    ["thieunhi", "2027-05-31", "2027-06-01"],
    ["thu", "2027-08-08", "2027-08-14"],
    ["quockhanh", "2027-09-01", "2027-09-05"],
    ["trungthu", "2027-09-09", "2027-09-15"],
    ["phunu", "2027-10-18", "2027-10-20"],
    ["dong", "2027-11-07", "2027-11-13"],
    ["nhagiao", "2027-11-19", "2027-11-20"],
    ["vanhoa", "2027-11-23", "2027-11-24"],
  ])("%s runs from %s to %s", (id, from, to) => {
    const next = (day: string, n: number) => vnDay(new Date(noon(day).getTime() + n * 86_400_000));
    expect(on(from)).toBe(id);
    expect(on(to)).toBe(id);
    expect(on(next(from, -1))).not.toBe(id);
    expect(on(next(to, 1))).not.toBe(id);
  });
  it("moves with the lunar calendar, and holidays come before seasons", () => {
    expect(on("2028-01-26")).toBe("tet");
    expect(on("2028-10-03")).toBe("trungthu");
    // Spring starts on 4 February 2029; the Kitchen God leaves on the 6th.
    expect(on("2029-02-04")).toBe("xuan");
    expect(on("2029-02-06")).toBe("tao");
  });
});

describe("yearOf", () => {
  it("names the year being welcomed", () => {
    expect(yearOf("2027-02-06")).toEqual({ year: "2027", lunarYear: "Đinh Mùi", animal: "Goat" });
    expect(yearOf("2027-02-06", "en").lunarYear).toBe("Goat");
    expect(yearOf("2026-12-31").year).toBe("2027");
    expect(yearOf("2028-01-26")).toMatchObject({ lunarYear: "Mậu Thân", animal: "Monkey" });
  });
});

describe("nextDayOf", () => {
  it("finds the first day of an effect, or today while it runs", () => {
    expect(nextDayOf("nammoi", "2026-12-22")).toBe("2026-12-31");
    expect(nextDayOf("noel", "2026-12-22")).toBe("2026-12-22");
    expect(nextDayOf("phunu", "2027-05-01")).toBe("2027-10-18");
  });
});
