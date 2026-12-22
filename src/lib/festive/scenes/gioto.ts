import { clamp, easeInOut, easeOut, INK, type Ink, lerp, PAPER, span, spring, TAU } from "../ink";
import type { Scene } from "../scene";

const { sin, cos, abs, ceil, min, PI } = Math;
const BRONZE = "#5c4117";
const LINE = "#e6c98d";
/** Seconds the drum is struck. */
const BEATS = [1, 1.6, 2.2, 3.4, 4, 4.6];

const BIRD = "M36 -6C22 -14 -8 -10 -30 3L-80 -5L-70 5L-84 15L-32 13C-8 18 20 12 36 2L74 4L38 -8Z";
const CREST = "M30 -9C18 -26 0 -26 -12 -20C2 -18 12 -10 18 -6Z";

/** The Lạc bird of the Đông Sơn drums. */
function lacBird(k: Ink, t: number) {
  const { c } = k;
  const flap = sin(t * 8);
  c.save();
  c.translate(2, 0);
  c.scale(1, 0.35 + 0.65 * flap);
  k.shape("M12 0L-30 -60L-46 -50L-20 2Z", "#7a4a00", 2.6);
  c.restore();
  k.shape(BIRD, "#d9b36a", 2.8);
  k.shape(CREST, "#7a4a00", 2.4);
  c.save();
  c.scale(1, 0.25 + 0.75 * flap);
  k.shape("M16 2L-16 -66L-28 -62L-34 -52L-42 -48L-14 6Z", "#d9b36a", 2.8);
  k.line("M6 0L-22 -52M-2 2L-32 -48", INK, 2);
  c.restore();
  k.circle(30, -4, 3, PAPER, 1.6);
  k.line("M-26 8H-60M-10 8H8", INK, 2);
}

/** The face of a bronze drum: a sun with fourteen rays, rings, a circle of birds. */
function drum(k: Ink, r: number, turn: number) {
  k.dot(0, 0, r + 5, INK);
  k.dot(0, 0, r, BRONZE);
  k.put(0, 0, turn, 1, () => {
    for (const ring of [0.965, 0.93, 0.86, 0.83, 0.61, 0.58, 0.51, 0.35, 0.32, 0.26])
      k.ring(0, 0, ring * r, 1.8, LINE);
    const sun = new Path2D();
    for (let i = 0; i < 28; i++) {
      const q = (i % 2 ? 0.085 : 0.25) * r;
      sun.lineTo(cos((i * PI) / 14) * q, sin((i * PI) / 14) * q);
    }
    sun.closePath();
    k.fill(sun, LINE);
    const thin = new Path2D();
    for (let i = 0; i < 72; i++) {
      const a = (i * TAU) / 72;
      thin.moveTo(cos(a) * r * 0.865, sin(a) * r * 0.865);
      thin.lineTo(cos(a + 0.045) * r * 0.925, sin(a + 0.045) * r * 0.925);
    }
    for (let i = 0; i < 40; i++) {
      const a = (i * TAU) / 40;
      const x = cos(a) * r * 0.545;
      const y = sin(a) * r * 0.545;
      thin.moveTo(x + r * 0.02, y);
      thin.arc(x, y, r * 0.02, 0, TAU);
    }
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24;
      const [from, to] = i % 2 ? [0.37, 0.49] : [0.49, 0.37];
      thin.moveTo(cos(a) * r * from, sin(a) * r * from);
      thin.lineTo(cos(a + TAU / 24) * r * to, sin(a + TAU / 24) * r * to);
    }
    k.line(thin, LINE, 1.7);
    for (let i = 0; i < 12; i++)
      k.put(0, 0, (i * TAU) / 12, 1, () => {
        k.c.translate(0, -r * 0.72);
        k.c.scale(-r / 560, r / 560);
        k.fill(BIRD, LINE);
        k.fill("M12 0L-30 -50L-46 -40L-20 2Z", LINE);
        k.fill(CREST, LINE);
      });
  });
}

/** Hùng Kings' day: a bronze drum sounds, its birds fly off. */
export const scene: Scene = {
  opening: 9.4,
  covers: true,
  start:
    () =>
    ({ k, t, pose, w, h, s }) => {
      const shown = easeOut(span(t, 0, 0.6)) * (1 - easeInOut(span(t, 6, 7.2)));
      const r = min(w, h) * 0.36;
      const cx = w / 2;
      const cy = h * 0.52;
      k.alpha(shown * 0.93, () => {
        k.c.fillStyle = "#eadbb9";
        k.c.fillRect(0, 0, w, h);
      });
      let hit = 0;
      for (const beat of BEATS) {
        const age = t - beat;
        if (age <= 0 || age >= 1.4) continue;
        hit = Math.max(hit, 1 - age / 0.3);
        const wave = age / 1.4;
        k.alpha((1 - wave) * shown, () =>
          k.ring(cx, cy, r * (1 + easeOut(wave) * 0.75), 5 * (1 - wave) + 1, "#7a4a00"),
        );
      }
      k.alpha(shown, () =>
        k.put(cx, cy, 0, spring(span(t, 0.1, 0.9)) * (1 + hit * 0.03), () => drum(k, r, t * 0.16)),
      );
      for (let i = 0; i < 9; i++) {
        const v = (t - 4.2 - i * 0.16) / 3.7;
        if (v <= 0 || v >= 1) continue;
        const a = (i / 9) * TAU;
        const place = ceil(i / 2) * (i % 2 ? 1 : -1);
        k.at(
          lerp(cx + cos(a) * r * 0.72, w + 320 - abs(place) * 74 * s, easeInOut(v)),
          lerp(cy + sin(a) * r * 0.72, h * 0.24 + place * 46 * s, easeOut(v)) - sin(v * PI) * 30,
          -0.12 * (1 - v),
          s * lerp(0.45, 0.95, easeOut(clamp(v * 3))),
          () => lacBird(k, pose + i * 0.13),
        );
      }
    },
};
