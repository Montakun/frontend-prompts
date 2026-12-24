import {
  BRIGHT,
  clamp,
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
import { carp, cloud } from "../shapes";

const { sin, atan2 } = Math;

/** Red robe, winged mandarin hat and no trousers, as the story tells. */
function kitchenGod(k: Ink, t: number) {
  const legs = "M-4 -4L14 20L24 18M8 -4L30 14L40 11";
  k.line(legs, INK, 10);
  k.line(legs, SKIN, 5);
  const b = sin(t * 8) * 5;
  k.shape(
    `M-14 -50C-30 -30 ${-46 - b} -8 ${-60 - b} ${2 + b}C-40 8 -10 6 22 2C24 -18 22 -40 14 -52Z`,
    SON,
  );
  k.shape("M-6 -34H20V-20H-8Z", GOLD, 2.4);
  k.line("M10 -44L36 -28L48 -36", INK, 11);
  k.line("M10 -44L36 -28L48 -36", SON, 6);
  k.circle(49, -37, 5, SKIN, 2.2);
  // The yearly report he takes to heaven.
  k.at(56, -54, 0.12, 1, () => {
    k.shape("M-7 -20H7V22H-7Z", PAPER, 2.2);
    k.line("M-3 -12V14M3 -12V10", INK, 1.6);
  });
  k.circle(4, -66, 16, SKIN, 2.8);
  k.line("M8 -58C0 -54 -2 -46 -4 -40M12 -58C18 -54 18 -48 22 -42M10 -54V-36", INK, 2.8);
  k.dot(6, -69, 2.2, INK);
  k.dot(15, -69, 2.2, INK);
  k.line("M2 -76L9 -74M13 -74L19 -77", INK, 2.4);
  k.circle(12, -63, 3, "#e08a6a", 1.4);
  k.shape("M-14 -76C-16 -92 -4 -96 4 -94C6 -106 22 -104 20 -90C24 -86 24 -80 22 -76Z", INK, 2);
  const f = sin(t * 14) * 5;
  k.shape(
    `M-12 -82C-30 ${-92 - f} -44 ${-88 - f} -48 ${-80 - f}C-40 -74 -24 -74 -12 -78ZM20 -82C38 ${-92 - f} 50 ${-88 - f} 54 ${-80 - f}C46 -74 32 -74 20 -78Z`,
    GOLD,
    2.2,
  );
  k.dot(5, -86, 3.6, BRIGHT);
}

/** The Kitchen God rides a carp up to heaven. */
export const scene: Scene = {
  opening: 8.3,
  start:
    () =>
    ({ k, t, pose, w, h, s }) => {
      const u = span(t, 0.5, 7.5);
      const x = (q: number) => lerp(-260 * s, w + 300 * s, q);
      const y = (q: number) => lerp(h * 0.86, h * 0.12, clamp(q) ** 1.25) + sin(q * 9) * 26 * s;
      for (let i = 0; i < 9; i++) {
        const q = i / 9 + 0.03;
        const a = span(u, q, q + 0.07);
        if (a <= 0) continue;
        k.alpha(clamp(1 - (t - 2.7 - 7 * q) / 1.2), () =>
          k.at(
            x(q),
            y(q) + 58 * s,
            0,
            s * spring(a) * (0.7 + noise(i) * 0.5),
            () => cloud(k, i % 3 ? PAPER : "#f3d9c4"),
            i % 2 ? 1 : -1,
          ),
        );
      }
      const slope = atan2(y(u + 0.01) - y(u - 0.01), x(u + 0.01) - x(u - 0.01));
      k.at(x(u), y(u), slope * 0.8, s * 1.25, () => {
        carp(k, pose, 230);
        k.put(8, -30, -slope * 0.55, 1, () => kitchenGod(k, pose));
      });
      for (const i of [1, 2]) {
        const q = u - i * 0.17;
        if (q > 0)
          k.at(x(q) - 30 * s, y(q) + 44 * s * i, slope, s * 0.7, () =>
            carp(k, pose + i, 150, i === 1 ? GOLD : PAPER),
          );
      }
    },
};
