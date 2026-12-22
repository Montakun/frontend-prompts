/**
 * Which festive effect the home page shows today. Dates are days in Vietnam (UTC+7, no DST),
 * both ends included. Only effects Phúc has approved are listed; the plan for the others is
 * "Hiệu ứng lễ và mùa" (project files, design/hieu-ung-le-mua).
 */
export type FestiveId = "noel";

const EVERY_YEAR: { id: FestiveId; from: string; to: string }[] = [
  { id: "noel", from: "12-18", to: "12-26" },
];

/** "2026-12-24" in Vietnam. */
export const vnDay = (now: Date) =>
  new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

export function festiveOn(now: Date): FestiveId | null {
  const day = vnDay(now).slice(5);
  return EVERY_YEAR.find((e) => day >= e.from && day <= e.to)?.id ?? null;
}
