import { isoWeek } from "@montakun/core";

/** "Week 49" and its Monday–Sunday range, counted in Asia/Ho_Chi_Minh (BA decision 8). */
export function vnWeek(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3_600_000); // UTC+7, no DST
  const week = isoWeek(vn);
  const monday = new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return { week, monday, sunday };
}
