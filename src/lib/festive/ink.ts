/**
 * Drawing kit for the festive canvas. Shapes look printed by hand: the colour sits a little off
 * the ink outline, and every drawing shifts slightly eight times a second.
 */
export const INK = "#1b1a17";
export const SON = "#c93a14";
export const PAPER = "#fbf7ef";
export const GOLD = "#f0b429";
export const TEAL = "#155e63";
export const SKIN = "#edbe97";

const { sin, floor, PI } = Math;
export const TAU = PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
/** The same "random" number for the same n. */
export const noise = (n: number) => {
  const x = sin(n * 127.1) * 43758.5;
  return x - floor(x);
};

const paths = new Map<string, Path2D>();
const path = (d: string) => {
  let p = paths.get(d);
  if (!p) {
    // Limbs in motion make new strings: keep the cache small.
    if (paths.size > 600) paths.clear();
    p = new Path2D(d);
    paths.set(d, p);
  }
  return p;
};

export class Ink {
  /** Seconds, for the hand-drawn shiver. */
  time = 0;
  constructor(readonly c: CanvasRenderingContext2D) {}

  /** A filled shape with an ink outline. */
  shape(d: string | Path2D, fill: string, width = 3, off = 1.8) {
    const { c } = this;
    const p = typeof d === "string" ? path(d) : d;
    c.save();
    c.translate(-off, off);
    c.fillStyle = fill;
    c.fill(p);
    c.restore();
    if (width) this.line(p, INK, width);
  }
  line(d: string | Path2D, colour = INK, width = 3) {
    this.c.strokeStyle = colour;
    this.c.lineWidth = width;
    this.c.stroke(typeof d === "string" ? path(d) : d);
  }
  circle(x: number, y: number, r: number, fill: string, width = 3) {
    const p = new Path2D();
    p.arc(x, y, r, 0, TAU);
    this.shape(p, fill, width);
  }
  dot(x: number, y: number, r: number, fill: string) {
    this.c.fillStyle = fill;
    this.c.beginPath();
    this.c.arc(x, y, r, 0, TAU);
    this.c.fill();
  }
  /** Draw at a place, turned and scaled. */
  at(x: number, y: number, turn: number, scale: number, draw: () => void) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(turn + (noise(floor(this.time * 8) + floor(x * 0.001)) - 0.5) * 0.014);
    c.scale(scale, scale);
    draw();
    c.restore();
  }
}
