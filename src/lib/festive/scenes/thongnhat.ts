import { easeInOut, easeOut, GOLD, INK, type Ink, lerp, noise, PAPER, span } from "../ink";
import type { Scene } from "../scene";
import { flag } from "../shapes";

const { sin } = Math;
const OPENING = 8;

function dove(k: Ink, t: number, i: number) {
  const { c } = k;
  const flap = sin(t * 10 + i);
  c.save();
  c.scale(1, 0.4 + 0.6 * flap);
  k.shape("M8 -2C0 -30 -14 -44 -38 -50C-40 -28 -30 -10 -14 2Z", "#e4e1d8", 2.4);
  c.restore();
  k.shape("M-24 2L-52 -4L-48 4L-54 12L-22 12Z", PAPER, 2.4);
  k.shape(
    "M38 -4C34 -14 22 -14 16 -8C0 -8 -16 -4 -26 6C-14 16 8 16 22 6C28 2 32 0 38 -4Z",
    PAPER,
    2.6,
  );
  k.shape("M36 -7L45 -3L36 -1Z", GOLD, 1.8);
  k.dot(29, -7, 1.9, INK);
  c.save();
  c.scale(1, 0.3 + 0.7 * flap);
  k.shape("M12 2C8 -30 -6 -50 -30 -58C-34 -34 -26 -10 -10 6Z", PAPER, 2.6);
  k.line("M2 -8L-20 -44M-4 -4L-26 -32", INK, 1.8);
  c.restore();
}

/** 30 April and 1 May: a line of flags under the header, white doves. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  start:
    () =>
    ({ k, t, pose, w, h, s, phone, header }) => {
      const down = easeOut(span(t, 0.1, 1.3));
      // Two garlands side by side.
      const y = (x: number) => {
        const q = (x / w) * 2;
        const f = (q % 1) * 2 - 1;
        return header + 6 - (1 - down) * 160 + (1 - f * f) * 34 * s + sin(t * 1.7 + q * 3) * 2;
      };
      const rope = new Path2D();
      for (let x = 0; x <= w + 8; x += 8) rope.lineTo(x, y(x));
      k.line(rope, INK, 2.6);
      const n = phone ? 4 : 7;
      const fw = 62 * s;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * w - fw / 2;
        k.put(x, y(x + fw / 2), sin(t * 2.2 + i) * 0.05, 1, () =>
          flag(k, t + i * 0.4, fw, 0.03, 2.4),
        );
      }
      for (let i = 0; i < (phone ? 7 : 12); i++) {
        const v = (t - 1.1 - noise(i) * 1.6) / 4.6;
        if (v <= 0 || v >= 1) continue;
        const flip = i % 3 === 0 ? -1 : 1;
        k.at(
          w * (0.1 + noise(i * 3) * 0.5 + flip * v * 0.55 + (flip < 0 ? 0.3 : 0)),
          lerp(h + 60, -90, easeInOut(v) * 0.4 + v * 0.6),
          flip * -0.5,
          s * (0.7 + noise(i * 9) * 0.55),
          () => dove(k, pose, i),
          flip,
        );
      }
    },
};
