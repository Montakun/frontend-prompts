import { BRIGHT, clamp, INK, type Ink, LEAF, lerp, noise, PAPER, span, spring } from "../ink";
import type { Scene } from "../scene";

const { sin, cos, abs, floor, atan2, PI } = Math;
const OPENING = 8;

function swallow(k: Ink, t: number, i: number) {
  const { c } = k;
  const flap = sin(t * 9 + i * 1.3);
  c.save();
  c.scale(1, flap);
  k.shape("M8 -2C-2 -26 -22 -42 -50 -46C-34 -30 -26 -14 -14 2Z", "#26354f", 2);
  c.restore();
  k.shape("M34 -2C24 -10 6 -10 -8 -5L-52 -14L-24 2L-50 14L-6 8C10 10 24 8 34 -2Z", "#2e4266", 2.4);
  k.shape("M34 -2C26 -8 18 -8 14 -3C18 3 26 3 34 -2Z", BRIGHT, 1.8);
  k.shape("M14 4C4 9 -8 9 -16 5C-6 0 6 0 14 4Z", PAPER, 0);
  k.dot(23, -5, 1.7, INK);
  c.save();
  c.scale(1, flap);
  k.shape("M10 0C0 -30 -20 -48 -48 -56C-34 -36 -24 -14 -10 4Z", "#2e4266", 2.4);
  c.restore();
}

function sprout(k: Ink, grown: number, lean: number, pale: boolean) {
  const stem = new Path2D();
  stem.moveTo(0, 0);
  stem.quadraticCurveTo(lean * 0.4, -16 * grown, lean, -28 * grown);
  k.line(stem, INK, 5);
  k.line(stem, LEAF, 2.2);
  k.put(lean, -28 * grown, 0, grown, () => {
    k.shape("M0 2C-4 -10 -16 -14 -22 -10C-18 0 -8 5 0 2Z", pale ? "#9cc255" : "#7dae45", 2);
    k.shape("M0 2C4 -12 16 -18 23 -13C19 -2 9 5 0 2Z", "#7dae45", 2);
  });
}

/** Spring: drizzle, sprouts on the edges of the page, swallows. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  start:
    () =>
    ({ k, t, pose, w, h, s, phone, ledges, header }) => {
      const thick = clamp(t / 1.2) * (0.25 + 0.75 * clamp(1 - (t - OPENING) / 2.5));
      const rain = new Path2D();
      for (let i = 0; i < ((w * h) / 7000) * thick; i++) {
        const speed = 170 + noise(i) * 130;
        const y = ((noise(i * 3) * (h + 40) + t * speed) % (h + 40)) - 20;
        const x = (noise(i * 7) * (w + 120) - y * 0.16 + 60) % (w + 60);
        rain.moveTo(x, y);
        rain.lineTo(x - 2.4, y + 13);
      }
      k.alpha(0.62, () => k.line(rain, "#7f9b8b", 1.5));

      ledges.forEach((l, j) => {
        // Low on the header: its links must stay readable all week.
        const size = s * (l.y === header ? 0.5 : 1);
        const n = floor(l.width / (phone ? 58 : 84)) + 1;
        for (let i = 0; i < n; i++) {
          const from = 0.6 + noise(i * 5 + j) * 3.2;
          const grown = spring(span(t, from, from + 1));
          if (grown <= 0.02) continue;
          const u = ((i + 0.2 + noise(i + j * 9) * 0.6) / n) * l.width;
          const lean = (noise(i * 3 + j) - 0.5) * 18 + sin(t * 1.5 + i) * 1.6;
          k.put(
            l.x + cos(l.tilt) * u,
            l.y + sin(l.tilt) * u + 1,
            0,
            size * (0.6 + noise(i + j) * 0.5),
            () => sprout(k, grown, lean, i % 3 === 0),
          );
        }
      });

      for (let i = 0; i < 7; i++) {
        const v = (t - 0.9 - i * 0.42) / 3.4;
        if (v <= 0 || v >= 1) continue;
        const flip = i % 2 ? -1 : 1;
        const x = (q: number) => (flip > 0 ? lerp(-70, w + 90, q) : lerp(w + 90, -70, q));
        const y = (q: number) =>
          h * (0.2 + noise(i) * 0.24) + sin(q * PI) * h * (0.12 + noise(i * 3) * 0.24);
        const slope = atan2(y(v + 0.01) - y(v), abs(x(v + 0.01) - x(v)));
        k.at(
          x(v),
          y(v),
          slope * flip,
          s * (0.75 + noise(i * 5) * 0.4),
          () => swallow(k, pose, i),
          flip,
        );
      }
    },
};
