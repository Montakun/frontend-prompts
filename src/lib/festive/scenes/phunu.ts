import {
  easeInOut,
  GOLD,
  INK,
  type Ink,
  LEAF,
  lerp,
  noise,
  PAPER,
  pick,
  PINK,
  SKIN,
  SON,
  span,
  spring,
  TAU,
  TEAL,
} from "../ink";
import type { Scene } from "../scene";
import { conicalHat } from "../shapes";

const { sin, cos, ceil, PI } = Math;
const OPENING = 9.2;
const DRESS = "#f6e7e0";

type Flower = (k: Ink, r: number) => void;
const daisy: Flower = (k, r) => {
  const petal = `M0 0C${-r * 0.24} ${-r * 0.5} ${-r * 0.2} ${-r} 0 ${-r}C${r * 0.2} ${-r} ${r * 0.24} ${-r * 0.5} 0 0Z`;
  for (let i = 0; i < 12; i++) k.put(0, 0, (i * TAU) / 12, 1, () => k.shape(petal, PAPER, 1.8, 1));
  k.circle(0, 0, r * 0.3, GOLD, 2.2);
};
const rose: Flower = (k, r) => {
  k.circle(0, 0, r * 0.82, SON, 2.6);
  k.line(
    `M0 0C${r * 0.3} ${-r * 0.3} ${-r * 0.4} ${-r * 0.4} ${-r * 0.34} 0C${-r * 0.3} ${r * 0.5} ${r * 0.5} ${r * 0.5} ${r * 0.55} ${-r * 0.05}C${r * 0.5} ${-r * 0.7} ${-r * 0.4} ${-r * 0.8} ${-r * 0.62} ${-r * 0.3}`,
    INK,
    2.2,
  );
};
const lotus: Flower = (k, r) => {
  const petal = `M0 0C${-r * 0.5} ${-r * 0.5} ${-r * 0.34} ${-r * 1.1} 0 ${-r * 1.35}C${r * 0.34} ${-r * 1.1} ${r * 0.5} ${-r * 0.5} 0 0Z`;
  for (const g of [-1.1, 1.1, -0.6, 0.6, 0])
    k.put(0, r * 0.4, g, 1, () => k.shape(petal, PINK, 2.2, 1.2));
};
const lily: Flower = (k, r) => {
  k.shape(
    `M${-r * 0.2} ${r * 0.8}C${-r * 0.3} 0 ${-r * 0.8} ${-r * 0.2} ${-r * 0.8} ${-r * 0.8}C${-r * 0.3} ${-r * 0.5} ${-r * 0.2} ${-r * 1.1} 0 ${-r * 1.1}C${r * 0.2} ${-r * 1.1} ${r * 0.3} ${-r * 0.5} ${r * 0.8} ${-r * 0.8}C${r * 0.8} ${-r * 0.2} ${r * 0.3} 0 ${r * 0.2} ${r * 0.8}Z`,
    PAPER,
    2.4,
  );
  k.line(`M0 ${-r * 0.1}V${-r * 0.7}`, GOLD, 3);
};
const FLOWERS = [daisy, rose, lotus, lily] as const;

function garden(k: Ink, t: number, a: number, w: number, h: number, s: number, end: number) {
  const n = ceil(w / (62 * s));
  for (let i = 0; i <= n; i++) {
    const late = noise(i + 3) * 0.4;
    const grown = spring(span(a, late, late + 0.55));
    const x = (i + (noise(i) - 0.5) * 0.7) * (w / n);
    // Mộc stands in the corner on the right.
    if (grown <= 0 || x > end) continue;
    const tall = (54 + noise(i * 5) * 92) * s * grown * (x > w * 0.56 ? 0.5 : 1);
    const lean = sin(t * 1.6 + i) * 5 * s;
    const stem = new Path2D();
    stem.moveTo(x, h + 6);
    stem.quadraticCurveTo(x + 4, h - tall * 0.5, x + lean, h - tall);
    k.line(stem, INK, 6.5 * s);
    k.line(stem, LEAF, 3 * s);
    k.put(x + 2, h - tall * 0.42, 0, s * grown, () =>
      k.shape(
        i % 2
          ? "M0 6C-8 -14 -26 -16 -34 -12C-28 2 -12 10 0 6Z"
          : "M0 6C8 -14 26 -16 34 -12C28 2 12 10 0 6Z",
        LEAF,
        2.2,
        1.2,
      ),
    );
    k.at(x + lean, h - tall, lean * 0.02, s * grown, () =>
      pick(FLOWERS, noise(i * 11) * 4)(k, 19 + noise(i) * 6),
    );
  }
}

const FRAME = "M-42 0L-8 0L-20 -42M-8 0L28 -38L-18 -34M42 0L27 -48L36 -56";
const BOUQUET = [
  [-52, -52, rose],
  [-78, -58, daisy],
  [-40, -78, daisy],
  [-66, -84, rose],
  [-92, -78, lily],
  [-54, -106, daisy],
  [-80, -108, rose],
  [-100, -98, daisy],
  [-68, -128, rose],
] as const;

/** The flower seller of Hà Nội on her bicycle. */
function bicycle(k: Ink, t: number) {
  const turn = t * 7;
  for (const x of [-42, 42]) {
    k.ring(x, 0, 27, 4.5);
    k.put(x, 0, turn, 1, () => k.line("M-26 0H26M0 -26V26M-18 -18L18 18M18 -18L-18 18", INK, 1.4));
  }
  k.line(`${FRAME}M-28 -44H-10M-42 0L-20 -36M-62 -34H-22`, INK, 7);
  k.line(`${FRAME}M-42 0L-20 -36`, TEAL, 3);
  k.shape("M-84 -34L-108 -70C-104 -130 -40 -140 -28 -72L-40 -34Z", LEAF, 2.8);
  BOUQUET.forEach(([x, y, flower], i) => k.at(x, y, i, 0.86, () => flower(k, 16)));

  const pedal = (phase: number, colour: string) => {
    const px = -8 + cos(phase) * 13;
    const py = sin(phase) * 13;
    const d = new Path2D();
    d.moveTo(-16, -48);
    d.lineTo((px - 16) / 2 + 20, (py - 48) / 2 - 8);
    d.lineTo(px, py);
    d.lineTo(px + 9, py);
    k.line(d, INK, 11);
    k.line(d, colour, 6.5);
  };
  pedal(turn + PI, "#d9d2c2");
  const b = sin(t * 9) * 5;
  k.shape(
    `M-24 -48C-40 -34 ${-52 - b} -22 ${-64 - b} ${-18 - b}C-48 -8 -30 -18 -12 -42Z`,
    DRESS,
    2.6,
  );
  k.shape("M-26 -46C-26 -70 -14 -90 -2 -92C10 -92 10 -72 0 -46Z", DRESS, 2.8);
  pedal(turn, PAPER);
  k.line("M-2 -82L18 -62L36 -57", INK, 9.5);
  k.line("M-2 -82L18 -62L36 -57", DRESS, 5);
  k.shape("M-14 -108C-22 -92 -20 -78 -14 -70C-6 -78 -4 -92 0 -104Z", INK, 1.5);
  k.circle(4, -104, 11, SKIN, 2.6);
  k.dot(9, -104, 1.7, INK);
  k.line("M7 -98Q10 -96 12 -99", SON, 2);
  k.put(3, -112, -0.08, 1, () => conicalHat(k, 30));
}

/** 8 March and 20 October: a bicycle full of flowers, a garden along the bottom. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  start:
    () =>
    ({ k, t, pose, w, h, s, phone, ground }) => {
      const low = easeInOut(span(t, 7.6, OPENING));
      // On phones it grows from the top of the tab bar.
      const lift = phone ? -56 * (1 - low * 0.4) : 0;
      k.put(0, low * 92 * s + lift, 0, 1, () =>
        garden(k, pose, span(t, 0.2, 2.6), w, h, s, w - (phone ? 84 : 124)),
      );
      if (t > 1.4 && t < OPENING)
        k.at(
          lerp(-120 * s, w + 150 * s, span(t, 1.5, 8.4)),
          ground - 40 * s - 2,
          sin(t * 7) * 0.012,
          s * 1.25,
          () => bicycle(k, pose),
        );
    },
};
