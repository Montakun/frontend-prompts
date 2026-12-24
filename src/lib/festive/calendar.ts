/**
 * Which festive effect the website shows today. Dates are days in Vietnam (UTC+7, no DST),
 * both ends included. The plan and the drawings Phúc reviews: "Hiệu ứng lễ và mùa" (project
 * files, design/hieu-ung-le-mua).
 */
export const FESTIVE_IDS = [
  "noel",
  "nammoi",
  "tao",
  "tet",
  "xuan",
  "phunu",
  "gioto",
  "thongnhat",
  "ha",
  "thieunhi",
  "thu",
  "quockhanh",
  "trungthu",
  "dong",
  "nhagiao",
  "vanhoa",
] as const;
export type FestiveId = (typeof FESTIVE_IDS)[number];

/**
 * Only these run on the website. Phúc approved Christmas on 2026-12-22 and the other 15 on
 * 2026-12-24; leave a new effect out of this list until its drawing is approved.
 * To look at any of them on your machine: `pnpm dev`, then /vi?festive=tet
 */
export const APPROVED: readonly FestiveId[] = FESTIVE_IDS;

/** Lunar days, computed for Vietnam (UTC+7): the Chinese calendar can differ by a day. */
const LUNAR: Record<number, { tao: string; tet: string; gioto: string; trungthu: string }> = {
  2027: { tao: "01-30", tet: "02-06", gioto: "04-16", trungthu: "09-15" },
  2028: { tao: "01-19", tet: "01-26", gioto: "04-04", trungthu: "10-03" },
  2029: { tao: "02-06", tet: "02-13", gioto: "04-23", trungthu: "09-22" },
  2030: { tao: "01-26", tet: "02-02", gioto: "04-12", trungthu: "09-12" },
  2031: { tao: "01-16", tet: "01-23", gioto: "04-01", trungthu: "10-01" },
};

/** "2026-12-24" in Vietnam. */
export const vnDay = (now: Date) =>
  new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
const plus = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);

type Run = readonly [id: FestiveId, from: string, to: string];

/** The effects of a year. Where two overlap the first wins, so holidays come before seasons. */
function runsOf(year: number): Run[] {
  const on = (day: string) => `${year}-${day}`;
  const lunar = LUNAR[year];
  const tet = lunar && on(lunar.tet);
  const holidays: Run[] = [
    ["nammoi", `${year - 1}-12-31`, on("01-02")],
    ["phunu", on("03-06"), on("03-08")],
    ["thongnhat", on("04-29"), on("05-01")],
    ["thieunhi", on("05-31"), on("06-01")],
    ["quockhanh", on("09-01"), on("09-05")],
    ["phunu", on("10-18"), on("10-20")],
    ["nhagiao", on("11-19"), on("11-20")],
    ["vanhoa", on("11-23"), on("11-24")],
    ["noel", on("12-18"), on("12-26")],
  ];
  if (lunar && tet)
    holidays.push(
      ["tao", plus(on(lunar.tao), -1), on(lunar.tao)],
      ["tet", plus(tet, -2), plus(tet, 6)],
      ["gioto", plus(on(lunar.gioto), -1), on(lunar.gioto)],
      ["trungthu", plus(on(lunar.trungthu), -6), on(lunar.trungthu)],
    );
  // Spring starts on 4 February, or after Tết when that is still going on.
  const spring =
    tet && plus(tet, -2) <= on("02-04") && plus(tet, 6) >= on("02-04") ? plus(tet, 7) : on("02-04");
  return [
    ...holidays,
    ["xuan", spring, plus(spring, 6)],
    ["ha", on("05-06"), on("05-12")],
    ["thu", on("08-08"), on("08-14")],
    ["dong", on("11-07"), on("11-13")],
  ];
}

export function festiveOn(now: Date, approved = APPROVED): FestiveId | null {
  const day = vnDay(now);
  const year = Number(day.slice(0, 4));
  // New Year starts on the last day of the year before.
  const today = [...runsOf(year), ...runsOf(year + 1)].filter(
    ([, from, to]) => day >= from && day <= to,
  );
  return today.find(([id]) => approved.includes(id))?.[0] ?? null;
}

/** The first day an effect runs on or after `day`, for looking at it out of season. */
export function nextDayOf(id: FestiveId, day: string): string | null {
  const year = Number(day.slice(0, 4));
  const runs = [year, year + 1, year + 2]
    .flatMap(runsOf)
    .filter((r) => r[0] === id && r[2] >= day)
    .sort((a, b) => (a[1] < b[1] ? -1 : 1));
  const next = runs[0];
  return next ? (next[1] > day ? next[1] : day) : null;
}

const STEMS = ["Canh", "Tân", "Nhâm", "Quý", "Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ"];
const BRANCHES = [
  ["Thân", "Monkey"],
  ["Dậu", "Rooster"],
  ["Tuất", "Dog"],
  ["Hợi", "Pig"],
  ["Tý", "Rat"],
  ["Sửu", "Buffalo"],
  ["Dần", "Tiger"],
  ["Mão", "Cat"],
  ["Thìn", "Dragon"],
  ["Tỵ", "Snake"],
  ["Ngọ", "Horse"],
  ["Mùi", "Goat"],
] as const;

/** The year being welcomed: its number, its animal, and its name for the greeting of Tết. */
export function yearOf(day: string, locale = "vi") {
  const year = Number(day.slice(0, 4)) + (day.slice(5) >= "12-31" ? 1 : 0);
  const [branch, animal] = BRANCHES[year % 12] ?? BRANCHES[0];
  return {
    year: String(year),
    lunarYear: locale === "vi" ? `${STEMS[year % 10] ?? ""} ${branch}` : animal,
    animal,
  };
}
