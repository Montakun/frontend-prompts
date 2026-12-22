import { clamp, easeOut, INK, lerp, noise, PAPER, SKIN, SON, span, TAU } from "../ink";
import { Falling } from "../falling";
import type { Frame, Scene } from "../scene";

const { sin, cos, min, max, floor, PI } = Math;
const OPENING = 7;

/** A stroke on the glass: seconds it starts and ends, its width, and the way it goes. */
interface Stroke {
  from: number;
  to: number;
  width: number;
  cloth?: boolean;
  at: (u: number) => readonly [number, number];
}

/** A window pane covered in breath: a finger draws a smiling face, then a cloth wipes it. */
class Glass {
  private readonly canvas = document.createElement("canvas");
  private drawn = -1;

  private strokes(w: number, h: number, s: number): Stroke[] {
    const r = min(w, h) * 0.23;
    const cx = w / 2;
    const cy = h * 0.43;
    const eye = (x: number) => (u: number) => [cx + x * r, cy - r * (0.34 - u * 0.26)] as const;
    return [
      {
        from: 1.3,
        to: 2.4,
        width: 17 * s,
        at: (u) => {
          const a = -PI / 2 + u * TAU * 1.02;
          return [cx + cos(a) * r, cy + sin(a) * r];
        },
      },
      { from: 2.55, to: 2.75, width: 19 * s, at: eye(-0.34) },
      { from: 2.9, to: 3.1, width: 19 * s, at: eye(0.34) },
      {
        from: 3.25,
        to: 3.75,
        width: 17 * s,
        at: (u) => {
          const a = PI * (0.88 - u * 0.76);
          return [cx + cos(a) * r * 0.58, cy + sin(a) * r * 0.58];
        },
      },
      {
        from: 4.5,
        to: 6.1,
        width: h * 0.29,
        cloth: true,
        at: (u) => {
          const row = floor(min(3.999, u * 4));
          const f = u * 4 - row;
          const x = lerp(-w * 0.1, w * 1.1, row % 2 ? 1 - f : f);
          return [x, h * (0.08 + row * 0.27 + f * 0.05)];
        },
      },
    ];
  }

  private breathe(c: CanvasRenderingContext2D, w: number, h: number) {
    this.canvas.width = max(1, floor(w));
    this.canvas.height = max(1, floor(h));
    c.fillStyle = "#a9bcc2";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 900; i++) {
      c.fillStyle = noise(i * 3) > 0.5 ? "rgba(255,255,255,.6)" : "rgba(98,124,132,.38)";
      c.beginPath();
      c.arc(noise(i) * w, noise(i + 0.5) * h, 0.8 + noise(i * 7) * 1.9, 0, TAU);
      c.fill();
    }
    c.globalCompositeOperation = "destination-out";
    c.lineCap = c.lineJoin = "round";
  }

  draw({ k, t, w, h, s }: Frame) {
    const c = this.canvas.getContext("2d");
    if (!c) return;
    // A window that changes size gets new breath, with everything drawn so far.
    if (this.canvas.width !== max(1, floor(w)) || this.canvas.height !== max(1, floor(h)))
      this.drawn = -1;
    if (this.drawn < 0) this.breathe(c, w, h);
    let tip: { x: number; y: number; cloth?: boolean } | null = null;
    for (const { from, to, width, at, cloth } of this.strokes(w, h, s)) {
      const u0 = span(max(0, this.drawn), from, to);
      const u1 = span(t, from, to);
      if (u1 > u0) {
        c.lineWidth = width;
        c.beginPath();
        for (let i = 0; i <= 24; i++) c.lineTo(...at(lerp(u0, u1, i / 24)));
        c.stroke();
      }
      if (t >= from && (t < to || !cloth)) {
        const [x, y] = at(u1);
        tip = { x, y, cloth };
      }
    }
    this.drawn = t;
    k.alpha(min(1, t * 1.6) * clamp(1 - (t - 5.9) * 1.6) * 0.95, () =>
      k.c.drawImage(this.canvas, 0, 0, w, h),
    );
    if (tip?.cloth)
      k.at(tip.x, tip.y, -0.2, s * 1.5, () => {
        k.shape("M-34 -30H34V34H-34Z", SON, 3.2);
        k.line("M-34 -14H34M-34 16H34", PAPER, 4);
      });
    else if (tip && t < 4.2)
      k.at(tip.x, tip.y, -0.5, s, () => {
        k.shape(
          "M-7 4C-9 -4 9 -4 7 4L10 46C24 44 34 54 30 74L24 112H-24L-28 70C-30 50 -16 46 -9 48Z",
          SKIN,
        );
        k.line("M10 46V66M20 52V70M-12 52V72", INK, 2.2);
        k.shape("M-28 106H30V140H-28Z", SON);
      });
  }
}

/** Winter: a misted window, then low fog and a few red leaves. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  covers: true,
  start: () => {
    const leaves = new Falling({
      kinds: ["almond"],
      colours: ["#a92a12", "#c4511d"],
      speed: [44, 70],
      sway: 44,
      rest: 4,
    });
    const glass = new Glass();
    return (f) => {
      const { k, t, w, h, s, ledges } = f;
      leaves.step(f, 6);
      leaves.draw(k, ledges);
      if (t < 6.8) glass.draw(f);
      const risen = easeOut(span(t, 5.4, OPENING));
      if (risen <= 0) return;
      for (let i = 0; i < 3; i++) {
        const y = h - (50 - i * 18) * s * risen;
        const fog = new Path2D();
        fog.moveTo(-10, h + 5);
        for (let x = -10; x <= w + 20; x += 20)
          fog.lineTo(x, y + sin(x * 0.008 + t * (0.25 + i * 0.12) + i * 2) * 13 * s);
        fog.lineTo(w + 20, h + 5);
        k.fill(fog, `rgba(226,234,235,${0.36 + i * 0.1})`);
      }
    };
  },
};
