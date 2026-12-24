import { easeInOut, easeOut, FLAG_RED, GOLD, INK, lerp, span } from "../ink";
import { Falling } from "../falling";
import type { Scene } from "../scene";
import { flag } from "../shapes";

const { sin, min, round } = Math;

/** National Day: the flag goes up its pole in the middle of the window. */
export const scene: Scene = {
  opening: 9,
  covers: true,
  start: () => {
    const confetti = new Falling({
      kinds: ["confetti"],
      colours: [FLAG_RED, GOLD, "#f7c948"],
      speed: [70, 150],
      sway: 30,
      rest: 0,
      spin: 3,
    });
    return (f) => {
      const { k, t, w, h, phone } = f;
      const shown = easeOut(span(t, 0, 0.5)) * (1 - easeInOut(span(t, 7.8, 8.9)));
      k.alpha(shown * 0.95, () => {
        k.c.fillStyle = "#f8ebcf";
        k.c.fillRect(0, 0, w, h);
      });
      k.alpha(shown, () => {
        // Narrower on phones, so that it rises clear of Mộc.
        const width = min(w * (phone ? 0.52 : 0.62), h * 0.86, 620);
        const x = w / 2 - width * 0.47;
        const top = lerp(h + 60, h * 0.13 - 16, easeOut(span(t, 0.1, 0.8)));
        const pole = new Path2D();
        pole.moveTo(x - 5, top);
        pole.lineTo(x - 5, h + 10);
        k.line(pole, INK, 13);
        k.line(pole, "#c99a4b", 8);
        const rings = new Path2D();
        for (let y = top + 50; y < h; y += 74) {
          rings.moveTo(x - 9, y);
          rings.lineTo(x - 1, y);
        }
        k.line(rings, INK, 2.4);
        k.circle(x - 5, top - 6, 9, GOLD);
        // Behind the flag: nothing may cover it.
        confetti.step(f, t > 3 ? 70 : 0, 0);
        confetti.draw(k, []);
        const y = lerp(h * 0.98, h * 0.13 + 12, easeInOut(span(t, 0.7, 3)));
        k.put(round(x), round(y), 0, 1, () => flag(k, t, width, 0.032 + 0.012 * sin(t * 0.8), 3.4));
      });
    };
  },
};
