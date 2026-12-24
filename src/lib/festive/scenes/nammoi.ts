import {
  clamp,
  easeInOut,
  easeOut,
  FLAG_RED,
  GOLD,
  BRIGHT,
  INK,
  type Ink,
  lerp,
  noise,
  PAPER,
  span,
  spring,
  STRAW,
} from "../ink";
import type { Scene } from "../scene";
import { firework } from "../shapes";

const { max, min } = Math;

/** Lunar dates of 31 December and 1 January, by the new year (computed for UTC+7). */
const LUNAR: Record<number, readonly [string, string]> = {
  2027: ["23 tháng Mười Một, Bính Ngọ", "24 tháng Mười Một, Bính Ngọ"],
  2028: ["4 tháng Chạp, Đinh Mùi", "5 tháng Chạp, Đinh Mùi"],
  2029: ["16 tháng Mười Một, Mậu Thân", "17 tháng Mười Một, Mậu Thân"],
  2030: ["27 tháng Mười Một, Kỷ Dậu", "28 tháng Mười Một, Kỷ Dậu"],
  2031: ["7 tháng Chạp, Canh Tuất", "8 tháng Chạp, Canh Tuất"],
};
const WEEKDAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/** x, y, second, colour, radius */
const FIREWORKS = [
  [0.2, 0.3, 3.1, BRIGHT, 150],
  [0.8, 0.26, 3.5, GOLD, 170],
  [0.5, 0.16, 4.1, "#7cc2c7", 130],
  [0.14, 0.58, 4.6, GOLD, 120],
  [0.87, 0.56, 4.9, BRIGHT, 140],
  [0.3, 0.2, 5.5, "#9cc255", 150],
  [0.7, 0.18, 5.9, BRIGHT, 170],
  [0.12, 0.3, 6.5, GOLD, 130],
  [0.88, 0.3, 6.8, "#7cc2c7", 140],
] as const;

/** A leaf of a Vietnamese block calendar: 200 wide, hanging from y = -98. */
function page(k: Ink, date: Date, lunar: string | undefined, red: boolean) {
  k.shape("M-100 -98H100V150H-100Z", PAPER, 3, 0);
  k.text(`Tháng ${date.getUTCMonth() + 1}`, 0, -62, 21, INK, "ui");
  k.text(String(date.getUTCDate()), 0, 58, 132, red ? FLAG_RED : INK, "display");
  k.line("M-82 84H82", STRAW, 2);
  k.text(WEEKDAYS[date.getUTCDay()] ?? "", 0, 110, 19, red ? FLAG_RED : INK, "ui");
  if (lunar) k.text(lunar, 0, 134, 12.5, "#5b5348", "ui");
}

function calendar(k: Ink, t: number, year: number) {
  const { c } = k;
  const [before, after] = LUNAR[year] ?? [];
  k.line("M0 -178V-140", PAPER, 3);
  k.dot(0, -180, 5, PAPER);
  k.shape("M-108 -142H108V-98H-108Z", FLAG_RED, 3, 0);
  k.text(String(t > 2.75 ? year : year - 1), 0, -110, 30, "#ffd75e", "display");
  k.put(5, 6, 0, 1, () => k.shape("M-100 -98H100V150H-100Z", STRAW, 3, 0));
  page(k, new Date(Date.UTC(year, 0, 1)), after, true);
  // The last leaf of the year is torn off and falls away.
  const pull = span(t, 2.1, 2.7);
  const gone = max(0, t - 2.7);
  if (gone < 1.6) {
    c.save();
    c.translate(gone * 170, -98 + gone * gone * 420 - gone * 120);
    c.rotate(-0.175 * easeInOut(pull) + gone * 1.4);
    c.transform(1, 0, -0.25 * pull, 1 - 0.18 * pull, 0, 0);
    c.translate(0, 98);
    page(k, new Date(Date.UTC(year - 1, 11, 31)), before, false);
    if (pull > 0) k.shape(`M100 150L${100 - 90 * pull} 150L100 ${150 - 90 * pull}Z`, STRAW, 2.6, 0);
    c.restore();
  }
  k.shape("M-104 -101H104V-95H-104Z", "#7e1f0e", 2, 0);
}

/** New Year: 31 December is torn off the block calendar, fireworks around 1 January. */
export const scene: Scene = {
  opening: 9,
  covers: true,
  start:
    () =>
    ({ k, t, w, h, s, day }) => {
      const year = Number(day.slice(0, 4)) + (day.slice(5) === "12-31" ? 1 : 0);
      const night = easeOut(span(t, 0, 0.5)) * (1 - easeInOut(span(t, 8, 9)));
      k.alpha(night * 0.93, () => {
        k.c.fillStyle = "#14192b";
        k.c.fillRect(0, 0, w, h);
      });
      FIREWORKS.forEach(([x, y, at, colour, r], i) => {
        const rise = span(t, at - 0.7, at);
        if (rise > 0 && rise < 1) {
          const ry = lerp(h, y * h, easeOut(rise));
          const trail = new Path2D();
          trail.moveTo(x * w, ry);
          trail.quadraticCurveTo(x * w + 5, ry + 24 * s, x * w - 2, ry + 52 * s * (1 - rise * 0.6));
          k.line(trail, colour, 4 * s);
        }
        firework(k, x * w, y * h, r * s * 1.15, span(t, at, at + 1.9), colour, s, noise(i) * 99);
      });
      k.alpha(night, () => {
        const size = s * min(1.05, w / 420) * spring(clamp((t - 0.25) / 0.55));
        k.at(w / 2, h * 0.5, 0, size, () => calendar(k, t, year));
      });
    },
};
