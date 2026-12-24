import { clamp, easeInOut, fontOf, INK, lerp, noise, PAPER, SKIN, span, spring } from "../ink";
import type { Scene } from "../scene";

const { sin, min, max } = Math;
const CHALK = "#f6f1e2";

/** Teachers' Day: a blackboard comes down and chalk writes the thanks. */
export const scene: Scene = {
  opening: 9,
  start:
    () =>
    ({ k, t, w, h, s, phone, header }) => {
      const { c } = k;
      const bw = min(w * 0.84, 680);
      const bh = min(bw * (phone ? 0.82 : 0.5), h * 0.6);
      const down = t < 7.6 ? spring(span(t, 0.1, 1)) : 1 - easeInOut(span(t, 7.7, 8.8));
      const y = lerp(-bh - 60, max(header + 34, h * 0.18), down);
      const x = (w - bw) / 2;
      c.save();
      c.translate(w / 2, y);
      c.rotate(sin(t * 6) * 0.02 * clamp(1.8 - t));
      c.translate(-w / 2, -y);
      k.line(
        new Path2D(`M${x + bw * 0.2} ${header - 300}V${y}M${x + bw * 0.8} ${header - 300}V${y}`),
      );
      const wood = new Path2D();
      wood.rect(x - 13, y - 13, bw + 26, bh + 26);
      k.shape(wood, "#b57f43", 3.4, 0);
      const board = new Path2D();
      board.rect(x, y, bw, bh);
      k.shape(board, "#2c4a3c", 3, 0);
      const wiped = new Path2D();
      for (let i = 0; i < 3; i++) {
        wiped.moveTo(x + 30, y + bh * (0.25 + i * 0.26));
        wiped.quadraticCurveTo(
          x + bw / 2,
          y + bh * (0.12 + i * 0.3),
          x + bw - 40,
          y + bh * (0.28 + i * 0.24),
        );
      }
      k.alpha(0.09, () => k.line(wiped, "#fff", 26));

      /** Where the chalk is now. */
      let chalk: [number, number] | null = null;
      const size = bw * (phone ? 0.19 : 0.1);
      const lines = phone
        ? [
            { words: "Cảm ơn", at: 0.34, from: 1.3, to: 2.7 },
            { words: "thầy cô", at: 0.58, from: 2.8, to: 4.2 },
          ]
        : [{ words: "Cảm ơn thầy cô", at: 0.46, from: 1.3, to: 4.2 }];
      for (const { words, at, from, to } of lines) {
        const u = span(t, from, to);
        c.font = fontOf("brush", size);
        const long = c.measureText(words).width;
        const left = w / 2 - long / 2;
        const base = y + bh * at;
        k.clip(left - 6, base - size * 1.3, (long + 12) * u, size * 2, () =>
          k.text(words, w / 2, base, size, CHALK),
        );
        if (t >= from && t < to)
          chalk = [left + long * u, base - size * 0.3 + sin(t * 26) * size * 0.3];
      }
      const under = span(t, 4.4, 5.1);
      if (under > 0) {
        const long = bw * 0.56;
        const left = w / 2 - long / 2;
        const base = y + bh * (phone ? 0.66 : 0.58);
        const wave = new Path2D();
        for (let i = 0; i <= 40 * under; i++)
          wave.lineTo(left + (long * i) / 40, base + sin(i * 0.7) * 3);
        k.line(wave, "#f0c75e", 4);
        if (under < 1) chalk = [left + long * under, base];
      }
      const date = span(t, 5.2, 6);
      if (date > 0) {
        k.clip(x, y + bh * 0.62, bw * (0.3 + 0.5 * date), bh, () =>
          k.text("20 tháng 11", w / 2, y + bh * (phone ? 0.86 : 0.82), size * 0.5, "#f2b8ae"),
        );
        if (date < 1) chalk = [w * 0.5 + bw * (0.4 * date - 0.2), y + bh * 0.78 + sin(t * 26) * 8];
      }
      if (chalk) {
        const [px, py] = chalk;
        k.at(px, py, 0.6, s, () => {
          k.shape("M0 0L40 -9L43 3L3 9Z", PAPER, 2.6);
          k.shape(
            "M36 -14C50 -22 78 -14 96 0L92 34C70 34 50 24 36 14C30 8 30 -10 36 -14Z",
            SKIN,
            2.8,
          );
          k.line("M40 4H60M42 12H60", INK, 2);
        });
        for (let i = 0; i < 7; i++) {
          const v = (t * 1.6 + noise(i)) % 1;
          k.alpha(1 - v, () => k.dot(px + (noise(i * 3) - 0.5) * 22, py + v * 46, 1.8, CHALK));
        }
      }
      c.restore();
    },
};
