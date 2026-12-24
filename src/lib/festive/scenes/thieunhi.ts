import {
  BRIGHT,
  easeOut,
  GOLD,
  INK,
  type Ink,
  lerp,
  PAPER,
  pick,
  PINK,
  span,
  STRAW,
  TAU,
  TEAL,
  WOOD,
} from "../ink";
import type { Scene } from "../scene";

const { sin, cos, max, atan2, PI } = Math;
const OPENING = 8;

const KITES = [
  (k: Ink) => {
    k.shape("M0 -52L36 -8L0 56L-36 -8Z", BRIGHT);
    k.shape("M0 -52L36 -8H-36Z", GOLD, 2.6);
    k.line("M0 -52V56", INK, 2.4);
  },
  // The flute kite of the Red River delta.
  (k: Ink) => {
    k.shape("M-70 8C-50 -44 50 -44 70 8C40 -12 -40 -12 -70 8Z", TEAL);
    k.shape("M-26 -14C-10 6 10 6 26 -14C10 -20 -10 -20 -26 -14Z", GOLD, 2.6);
    k.line("M0 -30V4M-40 -8L-28 -28M40 -8L28 -28", INK, 2.2);
    k.shape("M-30 -40H30V-34H-30Z", WOOD, 2);
  },
  (k: Ink) => {
    k.shape(
      "M-44 -10C-64 -44 -14 -56 0 -18C14 -56 64 -44 44 -10C62 22 18 34 0 6C-18 34 -62 22 -44 -10Z",
      PINK,
    );
    k.shape("M-4 -24H4V20H-4Z", INK, 0);
    k.circle(-28, -20, 7, PAPER, 2);
    k.circle(28, -20, 7, PAPER, 2);
  },
] as const;
const BOWS = [GOLD, BRIGHT, TEAL] as const;

function kite(k: Ink, t: number, i: number) {
  const tail = new Path2D();
  for (let j = 0; j <= 9; j++) {
    const x = sin(t * 5 - j * 0.7) * j * 2.4;
    const y = (i === 0 ? 54 : 10) + j * 13;
    tail.lineTo(x, y);
    if (j % 3 === 2) k.put(x, y, 0, 1, () => k.shape("M-9 -5L9 5V-5L-9 5Z", pick(BOWS, i), 1.8, 1));
  }
  k.line(tail, INK, 2.2);
  pick(KITES, i)(k);
}

function paperPlane(k: Ink) {
  k.shape("M34 0L-34 -24L-18 -2L-34 14Z", PAPER, 2.6);
  k.shape("M34 0L-18 -2L-16 20Z", STRAW, 2.6);
  k.line("M-24 -14L4 -5M-20 -9L-2 -3.5", "#9d917c", 1.6);
}

/** Children's Day: Mộc flies three kites, paper planes loop through. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  start:
    () =>
    ({ k, t, pose, w, h, s, phone, header, hand: [hx, hy] }) => {
      const places = phone
        ? [
            [0.26, 0.24],
            [0.74, 0.17],
          ]
        : [
            [0.57, 0.2],
            [0.34, 0.13],
            [0.8, 0.16],
          ];
      places.forEach(([px = 0, py = 0], i) => {
        const up = easeOut(span(t, 0.3 + i * 0.7, 3.4 + i * 0.7));
        const x = lerp(hx, px * w, up) + sin(t * 0.9 + i * 2) * 22 * s * up;
        const y = lerp(hy, header + 26 * s + py * h, up) + sin(t * 1.3 + i) * 12 * s * up;
        const string = new Path2D();
        string.moveTo(hx, hy);
        string.quadraticCurveTo(lerp(hx, x, 0.4), max(hy, y) - 10 + 50 * s * up, x, y);
        k.line(string, INK, 1.5);
        k.at(x, y, sin(pose * 1.7 + i * 2) * 0.2, s * lerp(0.3, phone ? 0.85 : 0.95, up), () =>
          kite(k, pose, i),
        );
      });
      if (t >= OPENING) return;
      for (let i = 0; i < 4; i++) {
        const v = (t - 1 - i * 1.1) / 3.6;
        if (v <= 0 || v >= 1) continue;
        const x = (q: number) => lerp(-60, w + 70, q) - sin(q * TAU) * w * 0.09;
        const y = (q: number) =>
          h * (0.72 - i * 0.1) - sin(q * PI * 1.4 + i) * h * 0.16 - cos(q * TAU) * 40 * s;
        const trail = new Path2D();
        for (let q = max(0, v - 0.2); q < v; q += 0.01) trail.lineTo(x(q), y(q));
        k.c.setLineDash([7, 9]);
        k.line(trail, "#7d7263", 2);
        k.c.setLineDash([]);
        k.at(x(v), y(v), atan2(y(v + 0.01) - y(v), x(v + 0.01) - x(v)), s * 0.95, () =>
          paperPlane(k),
        );
      }
    },
};
