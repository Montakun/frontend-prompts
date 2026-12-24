import { BRIGHT, clamp, easeOut, INK, type Ink, LEAF, lerp, span } from "../ink";
import { Falling } from "../falling";
import type { Scene } from "../scene";
import { blossom } from "../shapes";

const { sin, floor, min, PI } = Math;
const OPENING = 10.6;

/** x, y and turn of each leaf of the flame tree branch. */
const LEAVES = [
  [-60, -8, 1.9],
  [-120, -4, 2.2],
  [-176, 14, 1.5],
  [-236, 42, 2.1],
  [-300, 60, 1.7],
  [-90, -10, 1.2],
  [-330, 68, 2.4],
] as const;
const FLOWERS = [
  [-150, 0],
  [-186, 22],
  [-118, 14],
  [-256, 50],
  [-288, 74],
  [-228, 66],
  [-74, -4],
  [-44, 10],
  [-168, 46],
  [-322, 90],
] as const;

function flameBranch(k: Ink, t: number) {
  const branch = "M20 -30C-60 -6 -130 -10 -210 30C-262 56 -300 50 -340 70";
  k.line(branch, INK, 14);
  k.line(branch, "#7a5230", 8);
  LEAVES.forEach(([x, y, turn], i) =>
    k.put(x, y, turn - PI / 2 + sin(t * 1.4 + i) * 0.07, 1, () => {
      k.line("M0 0Q6 40 0 86", INK, 3);
      for (let j = 0; j < 9; j++)
        for (const side of [-1, 1])
          k.put(2, 10 + j * 8.6, side * -1.15, 1, () => {
            // The left row hangs from the other end of the leaflet.
            if (side < 0) k.c.translate(-22, 0);
            k.shape("M0 0C6 -4 16 -4 22 0C16 4 6 4 0 0Z", j % 2 ? "#5c9440" : LEAF, 1.3, 0.8);
          });
    }),
  );
  FLOWERS.forEach(([x, y], i) =>
    k.put(x, y, i, 1, () => blossom(k, 20 + (i % 3) * 3, "#e0301e", "#f7c948")),
  );
}

function dragonfly(k: Ink, t: number) {
  const { c } = k;
  const beat = floor(t * 24) % 2 ? 1 : 0.55;
  k.alpha(0.86, () => {
    for (const [x, turn] of [
      [6, -1.9],
      [-2, -2.3],
      [6, -1.25],
      [-2, -0.9],
    ] as const)
      k.put(x, -3, turn, 1, () => {
        c.scale(1, beat);
        k.shape("M0 0C10 -9 38 -9 46 0C38 7 10 6 0 0Z", "#f6fbf6", 1.8, 1);
      });
  });
  k.line("M4 0C-20 2 -40 2 -56 -6", INK, 8);
  k.line("M4 0C-20 2 -40 2 -56 -6", BRIGHT, 3.6);
  k.circle(6, 0, 8, BRIGHT, 2.4);
  k.circle(17, 0, 7, "#7e1f0e", 2.2);
}
/** Where a dragonfly stops, as shares of the window. */
const STOPS = [
  [-0.1, 0.5],
  [0.22, 0.66],
  [0.46, 0.38],
  [0.3, 0.8],
  [0.62, 0.7],
  [1.15, 0.3],
] as const;

/** Summer: a flame tree branch, dragonflies that dart and stop. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  start: () => {
    const petals = new Falling({ kinds: ["flame"], speed: [42, 84], sway: 40, rest: 8 });
    return (f) => {
      const { k, t, pose, w, h, s, phone, header, ledges } = f;
      petals.step(f, t < 8 ? 46 : 14);
      petals.draw(k, ledges);
      const away = (1 - easeOut(span(t, 0, 1.4))) * 360;
      k.put(w + 14 + away, header + 26 * s, sin(t * 0.8) * 0.014, s * (phone ? 0.72 : 1), () =>
        flameBranch(k, pose),
      );
      if (t >= OPENING) return;
      for (let i = 0; i < 3; i++) {
        const age = t - 1.2 - i * 0.7;
        if (age <= 0) continue;
        const leg = min(STOPS.length - 2, floor(age / 1.5));
        const [x0, y0] = STOPS[leg] ?? STOPS[0];
        const [x1, y1] = STOPS[leg + 1] ?? STOPS[0];
        const q = easeOut(clamp((age / 1.5 - leg) * 1.9));
        k.at(
          (lerp(x0, x1, q) + i * 0.07) * w,
          (lerp(y0, y1, q) - i * 0.07) * h + sin(t * 9 + i) * 3,
          -0.12,
          s * 0.95,
          () => dragonfly(k, pose + i),
          x1 < x0 ? -1 : 1,
        );
      }
    };
  },
};
