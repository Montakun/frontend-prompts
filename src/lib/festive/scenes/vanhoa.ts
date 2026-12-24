import {
  easeInOut,
  easeOut,
  FLAG_RED,
  GOLD,
  INK,
  type Ink,
  lerp,
  noise,
  PAPER,
  SKIN,
  SON,
  span,
  spring,
} from "../ink";
import type { Scene } from "../scene";

const { sin, cos, ceil, PI } = Math;

/** Chú Tễu, who opens every water puppet show. */
function teu(k: Ink, t: number) {
  k.shape("M-26 60C-34 20 -30 -4 -18 -10H18C30 -4 34 20 26 60Z", SKIN);
  k.shape("M-26 60C-36 18 -30 -4 -16 -10L-6 60ZM26 60C36 18 30 -4 16 -10L6 60Z", FLAG_RED, 2.8);
  k.dot(0, 34, 2.4, INK);
  k.line("M-24 0L-44 26L-34 40", INK, 12);
  k.line("M-24 0L-44 26L-34 40", SKIN, 7);
  k.put(24, 0, -0.4 + sin(t * 8) * 0.4, 1, () => {
    k.line("M0 0L22 -20L20 -46", INK, 12);
    k.line("M0 0L22 -20L20 -46", SKIN, 7);
  });
  k.circle(0, -36, 27, SKIN);
  k.shape(
    "M-20 -54C-32 -58 -34 -74 -24 -78C-14 -76 -12 -64 -14 -58ZM20 -54C32 -58 34 -74 24 -78C14 -76 12 -64 14 -58Z",
    INK,
    1.6,
  );
  k.shape("M-6 -62C-8 -72 8 -72 6 -62Z", INK, 1);
  k.dot(-9, -39, 3, INK);
  k.dot(9, -39, 3, INK);
  k.line("M-15 -48Q-9 -52 -4 -48M4 -48Q9 -52 15 -48", INK, 2.6);
  k.shape("M-13 -28Q0 -12 13 -28Z", PAPER, 2.6);
  k.dot(-18, -30, 4, "#e79a80");
  k.dot(18, -30, 4, "#e79a80");
}

/** A water puppet dragon with its head at x, y; what is under `water` is hidden. */
function dragon(k: Ink, t: number, x0: number, y0: number, s: number, water: number, w: number) {
  const hy = y0 + sin(t * 3.6) * 34 * s - 12 * s;
  k.clip(0, 0, w, water, () => {
    for (let i = 26; i >= 1; i--) {
      const wave = t * 3.6 - i * 0.44;
      const r = (25 - i * 0.62) * s;
      k.put(x0 - i * 17 * s, y0 + sin(wave) * 44 * s, -cos(wave) * 0.7, 1, () => {
        const fin = new Path2D();
        fin.moveTo(-9 * s, -r + 3);
        fin.lineTo(2 * s, -r - 15 * s);
        fin.lineTo(10 * s, -r + 3);
        fin.closePath();
        if (i % 2) k.shape(fin, SON, 2.2);
        k.circle(0, 0, r, i % 2 ? GOLD : "#e39a1c", 2.4);
        const scale = new Path2D();
        scale.moveTo(-r * 0.6, r * 0.35);
        scale.quadraticCurveTo(0, r * 0.9, r * 0.6, r * 0.35);
        k.line(scale, INK, 2);
      });
    }
    k.put(x0 + 10 * s, hy, cos(t * 3.6) * -0.24, s, () => {
      const horns = "M-8 -26C-20 -44 -36 -50 -48 -48M4 -28C0 -48 -10 -60 -22 -64";
      k.line(horns, INK, 10);
      k.line(horns, PAPER, 5);
      k.shape(
        "M-30 8C-46 4 -52 -8 -50 -20C-40 -16 -40 -28 -34 -32C-28 -22 -18 -26 -12 -30L0 14Z",
        SON,
        2.8,
      );
      k.shape("M24 12C40 16 60 18 70 24C62 34 34 34 14 24Z", SON, 2.8);
      k.shape(
        "M-28 -4C-28 -30 4 -36 20 -24C34 -26 60 -24 74 -12C80 -2 72 8 60 8C40 6 30 10 20 14C-6 22 -28 14 -28 -4Z",
        GOLD,
        3.2,
      );
      k.line("M36 9l4 8l5 -9l5 9l5 -9", PAPER, 3.4);
      k.circle(68, -13, 4, SON, 2);
      k.circle(14, -14, 10, PAPER, 2.8);
      k.dot(17, -13, 4.6, INK);
      k.line("M2 -26Q14 -34 26 -24", INK, 3.4);
      k.line("M70 -4C84 -2 88 -16 98 -14M64 6C76 14 84 8 94 14", INK, 2.8);
    });
  });
  return [x0 + 86 * s, hy] as const;
}

function waves(k: Ink, t: number, y: number, w: number, h: number, s: number) {
  const q = 44 * s;
  (["#4c8c7b", "#3a7667", "#2b6154"] as const).forEach((colour, i) => {
    const top = y + i * 17 * s;
    const shift = ((t * (24 + i * 14) * (i % 2 ? -1 : 1)) % q) - q;
    const p = new Path2D();
    p.moveTo(-40, h + 10);
    p.lineTo(-40, top);
    for (let x = shift - q; x < w + q * 2; x += q)
      p.quadraticCurveTo(x + q / 2, top - 15 * s, x + q, top);
    p.lineTo(w + 80, h + 10);
    p.closePath();
    k.fill(p, colour);
    k.line(p, INK, 2.6);
  });
}

/** Vietnamese Culture Day: a water puppet show. */
export const scene: Scene = {
  opening: 10,
  start:
    () =>
    ({ k, t, pose, w, h, s, phone }) => {
      const open = easeInOut(span(t, 0.1, 1.5)) * (1 - easeInOut(span(t, 8.6, 9.9)));
      const water = lerp(h + 60, h * 0.7, open);
      const top = -(1 - open) * 90;
      const n = ceil(w / (76 * s));
      const q = w / n;
      for (let i = 0; i < n; i++)
        k.put(i * q, top, 0, 1, () => {
          const cloth = new Path2D(`M0 0H${q}V${40 * s}Q${q / 2} ${86 * s} 0 ${40 * s}Z`);
          k.shape(cloth, i % 2 ? FLAG_RED : "#a92a12", 2.8, 0);
          k.line(`M4 ${38 * s}Q${q / 2} ${76 * s} ${q - 4} ${38 * s}`, GOLD, 3);
          k.line(`M${q / 2} ${64 * s}v${15 * s}`, GOLD, 5);
        });

      const up = spring(span(t, 1.5, 2.2)) * (1 - easeOut(span(t, 7.8, 8.6)));
      k.clip(0, 0, w, water + 6, () =>
        k.at(
          w * (phone ? 0.24 : 0.17),
          water + 70 * s - up * 122 * s + sin(pose * 5) * 4,
          sin(pose * 4) * 0.07,
          s * 1.35,
          () => teu(k, pose),
        ),
      );
      const u = span(t, 1.9, 8.8);
      if (u > 0 && u < 1) {
        const x = lerp(-90, w + 480 * s, u);
        const [mx, my] = dragon(k, pose, x, water - 8 * s, s * 1.2, water + 8 * s, w);
        if (mx < w + 40)
          for (let i = 0; i < 16; i++) {
            const v = (t * 1.5 + i / 16) % 1;
            const y = my - sin(v * PI) * 62 * s + v * v * 66 * s;
            if (y < water + 10)
              k.circle(mx + v * 170 * s, y, (3 + noise(i) * 4) * s, "#cde7e0", 1.8);
          }
      }
      k.alpha(0.94, () => waves(k, t, water, w, h, s));
    },
};
