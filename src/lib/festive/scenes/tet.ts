import {
  clamp,
  easeInOut,
  easeOut,
  FLAG_RED,
  GOLD,
  INK,
  type Ink,
  lerp,
  noise,
  PINK,
  SON,
  span,
  spring,
  TAU,
} from "../ink";
import { yearOf } from "../calendar";
import { Falling } from "../falling";
import type { Scene } from "../scene";
import { BODY, blossom, leg } from "../shapes";

const { sin, cos, abs, min } = Math;
const OPENING = 9.4;

const TRUNK = [
  [0, 0],
  [-58, 26],
  [-112, 34],
  [-168, 66],
  [-226, 72],
  [-280, 104],
] as const;
/** Joint of the trunk they start from, and where they end. */
const TWIGS = [
  [1, -86, -26],
  [2, -140, 96],
  [3, -210, 22],
  [4, -262, 42],
  [3, -178, 122],
] as const;
const FLOWERS = [
  ...TRUNK.slice(1),
  ...TWIGS.map(([, x, y]) => [x, y] as const),
  [-34, 8],
  [-84, 40],
  [-140, 42],
  [-196, 78],
  [-100, -4],
  [-124, 66],
  [-236, 52],
  [-252, 96],
] as const;

/** A branch that grows to the left from its corner, then blooms; `a` from 0 to 1. */
function branch(k: Ink, a: number, colour: string, heart: string, seed: number) {
  const joint = (i: number) => TRUNK[i] ?? TRUNK[0];
  const n = a * (TRUNK.length - 1);
  const trunk = new Path2D();
  trunk.moveTo(0, 0);
  for (let i = 1; i <= n + 1 && i < TRUNK.length; i++) {
    const f = clamp(n - i + 1);
    const [x0, y0] = joint(i - 1);
    const [x1, y1] = joint(i);
    trunk.lineTo(lerp(x0, x1, f), lerp(y0, y1, f));
  }
  const twigs = new Path2D();
  for (const [i, x, y] of TWIGS) {
    const f = easeOut(clamp(n - i));
    if (f <= 0) continue;
    const [x0, y0] = joint(i);
    twigs.moveTo(x0, y0);
    twigs.lineTo(lerp(x0, x, f), lerp(y0, y, f));
  }
  const bark = "#7a5230";
  k.line(twigs, INK, 7);
  k.line(twigs, bark, 3);
  k.line(trunk, INK, 13);
  k.line(trunk, bark, 8);
  FLOWERS.forEach(([x, y], i) => {
    const from = 0.35 + abs(x) / 420 + noise(i + seed) * 0.2;
    const f = spring(span(a * 1.7, from, from + 0.4));
    if (f <= 0.02) return;
    k.put(x + (noise(i) - 0.5) * 12, y + (noise(i + 9) - 0.5) * 14, noise(i * 7) * 6, f, () => {
      if (i % 4 === 3) k.shape("M0 6C-8 0 -5 -9 0 -9C5 -9 8 0 0 6Z", colour, 1.9, 1);
      else blossom(k, 12 + noise(i + seed) * 6, colour, heart);
    });
  });
}

/** A red scroll with gold words that rolls down, `a` from 0 to 1. */
function scroll(k: Ink, x: number, a: number, words: readonly string[], w: number, h: number) {
  if (a <= 0) return;
  k.put(x, 0, 0, 1, () => {
    k.clip(-w, 0, w * 2, h * a, () => {
      k.shape(`M${-w / 2} 0H${w / 2}V${h}H${-w / 2}Z`, FLAG_RED, 3, 0);
      k.line(`M${-w / 2 + 6} 8H${w / 2 - 6}V${h - 8}H${-w / 2 + 6}Z`, GOLD, 2);
      const row = (h - 40) / words.length;
      words.forEach((word, i) =>
        k.text(word, 0, 20 + row * (i + 0.62), min(w * 0.28, row * 0.6), "#ffd75e"),
      );
    });
    for (const y of [0, h * a]) {
      const rod = new Path2D();
      rod.rect(-w / 2 - 8, y - 6, w + 16, 12);
      k.shape(rod, "#7a3b12", 2.6, 0);
    }
  });
}

function goat(k: Ink, t: number) {
  const f = t * 9;
  const near = "#fbf3e4";
  const far = "#e3d3b8";
  leg(k, -22, 4, f + 0.6, far, 34);
  leg(k, 20, 4, f + 3.4, far, 34);
  k.shape("M-34 -12L-46 -22L-42 -6Z", near, 2.4);
  k.shape(BODY, near);
  k.line("M-20 -10C-16 -6 -12 -6 -8 -10M-2 -4C2 0 6 0 10 -4M-22 4C-18 8 -14 8 -10 4", "#b9a583", 2);
  leg(k, -27, 6, f, near, 36);
  leg(k, 25, 6, f + 2.8, near, 36);
  k.shape("M34 -50C22 -62 10 -58 6 -44C16 -52 24 -48 30 -40Z", "#c79a52", 2.6);
  k.shape(
    "M14 -14C22 -30 26 -44 36 -50C48 -54 62 -40 66 -32C66 -24 54 -24 48 -28C44 -18 40 -8 32 -2C24 2 16 -4 14 -14Z",
    near,
  );
  k.shape("M50 -26C50 -16 46 -12 44 -6C54 -10 58 -18 58 -25Z", far, 2.2);
  k.shape("M34 -44C24 -44 18 -38 18 -34C26 -32 32 -36 34 -44Z", near, 2.4);
  k.dot(48, -40, 2.6, INK);
  k.line("M58 -28H64", INK, 2);
  k.shape("M20 -20L42 -10L38 -1L16 -10Z", FLAG_RED, 2.4);
  k.circle(35, 0, 5, GOLD, 2);
}

function luckyMoney(k: Ink) {
  k.shape("M-12 -18H12V18H-12Z", FLAG_RED, 2.4);
  k.line("M-12 -10L0 -2L12 -10", GOLD, 2.2);
  k.dot(0, 5, 5, GOLD);
}

/**
 * Tết: peach and apricot branches bloom, two scrolls roll down, red envelopes fly. The goat
 * runs in years of the Goat; the other years need an animal of their own.
 */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  start: () => {
    const petals = new Falling({
      kinds: ["peach", "peach", "apricot"],
      speed: [34, 70],
      sway: 34,
      rest: 9,
    });
    return (f) => {
      const { k, t, pose, w, h, s, phone, header, ground, ledges, day } = f;
      petals.step(f, t < OPENING ? 60 : 18);
      petals.draw(k, ledges);

      const grown = easeOut(span(t, 0, 2.4));
      const size = s * (phone ? 0.72 : 1);
      k.put(w + 6, header + 4, 0, size, () => branch(k, grown, PINK, "#fff3c4", 1));
      if (!phone && t < OPENING) {
        // The apricot branch goes back: its corner has the logo.
        k.c.save();
        k.c.translate(-6, header + 14);
        k.c.scale(-size * 0.82, size * 0.82);
        branch(k, grown * (1 - span(t, 8, 9)), GOLD, SON, 5);
        k.c.restore();
      }

      const down = easeInOut(span(t, 1, 2.3)) * (1 - easeInOut(span(t, 7, 8.2)));
      const sw = min(84, w * 0.15);
      const sh = min(h * 0.68, 440);
      k.put(0, header + 12, 0, 1, () => {
        scroll(k, sw * 0.5 + w * 0.045, down, ["Chúc", "mừng", "năm", "mới"], sw, sh);
        scroll(k, w - sw * 0.5 - w * 0.045, down, ["Vạn", "sự", "như", "ý"], sw, sh);
      });

      if (t <= 2 || t >= OPENING) return;
      const u = span(t, 2.2, 8.4);
      if (yearOf(day).animal === "Goat")
        k.at(
          lerp(-80, w + 90, u),
          ground - (46 + abs(sin(u * 22)) * 34) * s,
          cos(u * 22) * 0.1,
          s * 1.2,
          () => goat(k, pose),
        );
      for (let i = 1; i < 7; i++) {
        const age = (u - i / 7) * 6.2;
        if (age <= 0 || age >= 2.6) continue;
        const y = ground - 60 * s - 70 * s * age + 120 * s * age * age;
        k.alpha((2.6 - age) * 2, () =>
          k.at(
            (i / 7) * w - 20,
            min(ground - 14 * s, y),
            (clamp(age, 0, 1.2) * (i % 2 ? 4 : -3)) % TAU,
            s * 0.9,
            () => luckyMoney(k),
          ),
        );
      }
    };
  },
};
