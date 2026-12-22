import { lerp, noise, span } from "../ink";
import { Falling } from "../falling";
import type { Scene } from "../scene";

const { sin, PI } = Math;
const OPENING = 8.6;

/** Autumn: two gusts carry leaves across the page. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  start: () => {
    const leaves = new Falling({
      kinds: ["almond", "dracontomelon", "dracontomelon"],
      colours: ["#e2a02b", "#d9742b", "#c4511d", "#edc04f"],
      speed: [52, 104],
      sway: 40,
      rest: 9,
    });
    return (f) => {
      const { k, t, w, h, s, ledges } = f;
      const gusts =
        190 * s * sin(span(t, 0.6, 4.6) * PI) + 150 * s * sin(span(t, 5, 7.6) * PI) + 14;
      leaves.step(f, t < 8 ? 74 : 16, gusts);
      leaves.draw(k, ledges);
      if (t >= OPENING) return;
      for (let i = 0; i < 8; i++) {
        const v = (t - 0.5 - i * 0.8) / 1.9;
        if (v <= 0 || v >= 1) continue;
        const y = h * (0.16 + noise(i * 3) * 0.66);
        const long = w * 0.36;
        const x = lerp(-long, w + 60, v);
        const wind = new Path2D();
        wind.moveTo(x, y);
        wind.bezierCurveTo(x + long * 0.3, y - 16, x + long * 0.6, y + 16, x + long * 0.86, y);
        if (i % 2 === 0)
          wind.bezierCurveTo(
            x + long * 1.02,
            y - 14,
            x + long,
            y - 48 * s,
            x + long * 0.9,
            y - 38 * s,
          );
        k.alpha(sin(v * PI), () => k.line(wind, "#8a7a5e", 3.2 * s));
      }
    };
  },
};
