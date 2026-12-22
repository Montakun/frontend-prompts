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
export const BRIGHT = "#f2542d";
export const STRAW = "#e9ddc7";
export const LEAF = "#3f7a3a";
export const WOOD = "#9a6533";
export const PINK = "#ee8fa0";
/** The red and the yellow of the national flag. */
export const FLAG_RED = "#da251d";
export const FLAG_YELLOW = "#ffff00";

const { sin, floor, PI } = Math;
export const TAU = PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
/** From 0 to 1, a little past it, and back. */
export const spring = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
export const pick = <T>(list: readonly [T, ...T[]], n: number): T =>
  list[Math.abs(floor(n)) % list.length] ?? list[0];
/** The same "random" number for the same n. */
export const noise = (n: number) => {
  const x = sin(n * 127.1) * 43758.5;
  return x - floor(x);
};

const FONTS = {
  brush: { weight: 800, variable: "--font-brush-src" },
  display: { weight: 800, variable: "--font-display-src" },
  ui: { weight: 600, variable: "--font-ui-src" },
};
export type FontName = keyof typeof FONTS;
const families = new Map<FontName, string>();
/** next/font gives each family a generated name, kept in a CSS variable of the root. */
export function fontOf(name: FontName, size: number) {
  let family = families.get(name);
  if (family === undefined) {
    const { variable } = FONTS[name];
    family =
      getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || "sans-serif";
    families.set(name, family);
  }
  return `${FONTS[name].weight} ${size}px ${family}`;
}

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
  /** A circle with no fill. */
  ring(x: number, y: number, r: number, width = 3, colour = INK) {
    const p = new Path2D();
    p.arc(x, y, r, 0, TAU);
    this.line(p, colour, width);
  }
  /** Colour only, no outline and no offset. */
  fill(d: string | Path2D, colour: string) {
    this.c.fillStyle = colour;
    this.c.fill(typeof d === "string" ? path(d) : d);
  }
  dot(x: number, y: number, r: number, fill: string) {
    this.c.fillStyle = fill;
    this.c.beginPath();
    this.c.arc(x, y, r, 0, TAU);
    this.c.fill();
  }
  /** Centred text in one of the fonts of the page. */
  text(s: string, x: number, y: number, size: number, colour: string, font: FontName = "brush") {
    const { c } = this;
    c.font = fontOf(font, size);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = colour;
    c.fillText(s, x, y);
  }
  /** Draw see-through; nested calls multiply. */
  alpha(a: number, draw: () => void) {
    if (a <= 0.004) return;
    const { c } = this;
    c.save();
    c.globalAlpha *= clamp(a);
    draw();
    c.restore();
  }
  /** Draw moved, turned and scaled, without the shiver of `at`. */
  put(x: number, y: number, turn: number, scale: number, draw: () => void) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(scale, scale);
    draw();
    c.restore();
  }
  /** Draw only inside a rectangle. */
  clip(x: number, y: number, w: number, h: number, draw: () => void) {
    const { c } = this;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    draw();
    c.restore();
  }
  /** Draw at a place, turned and scaled; `flip` -1 mirrors it. */
  at(x: number, y: number, turn: number, scale: number, draw: () => void, flip = 1) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(turn + (noise(floor(this.time * 8) + floor(x * 0.001)) - 0.5) * 0.014);
    c.scale(scale * flip, scale);
    draw();
    c.restore();
  }
}
