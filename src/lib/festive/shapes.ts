import {
  BRIGHT,
  clamp,
  FLAG_RED,
  FLAG_YELLOW,
  GOLD,
  INK,
  type Ink,
  noise,
  PAPER,
  STRAW,
  TAU,
} from "./ink";

const { sin, cos, min, round, PI } = Math;

/** The trunk of an animal on four legs, about 70 wide. */
export const BODY =
  "M-36 -4C-38 -22 -14 -22 6 -20C24 -21 36 -14 33 0C31 13 14 15 -2 13C-20 15 -35 12 -36 -4Z";

/** One leg with a knee, running. */
export function leg(k: Ink, x: number, y: number, phase: number, colour: string, length = 41) {
  const a = sin(phase) * 0.95;
  const b = a - 0.75 + 0.7 * cos(phase);
  const kx = x + sin(a) * length * 0.5;
  const ky = y + cos(a) * length * 0.5;
  const p = new Path2D();
  p.moveTo(x, y);
  p.lineTo(kx, ky);
  p.lineTo(kx + sin(b) * length * 0.5, ky + cos(b) * length * 0.5);
  k.line(p, INK, 9.5);
  k.line(p, colour, 5);
}

export function cloud(k: Ink, colour = PAPER) {
  k.shape(
    "M-58 16C-78 16 -76 -10 -56 -9C-56 -32 -26 -36 -16 -19C-8 -38 28 -34 26 -10C48 -16 62 16 38 16Z",
    colour,
    2.8,
  );
  k.line(
    "M-52 6C-46 -4 -36 2 -42 8M-10 4C-4 -12 14 -6 8 4C4 8 -1 4 3 1M30 7C34 0 42 4 37 9",
    INK,
    2.2,
  );
}

export function conicalHat(k: Ink, r: number) {
  k.shape(`M0 ${-r * 0.62}L${r} 0Q0 ${r * 0.28} ${-r} 0Z`, STRAW, 2.6);
  k.line(
    `M${-r * 0.42} ${-r * 0.34}Q0 ${-r * 0.2} ${r * 0.42} ${-r * 0.34}M${-r * 0.7} ${-r * 0.13}Q0 ${r * 0.06} ${r * 0.7} ${-r * 0.13}`,
    "#8d8063",
    1.4,
  );
}

/** A flower with five petals. */
export function blossom(k: Ink, r: number, colour: string, heart = GOLD) {
  const petal = `M0 0C${-r * 0.62} ${-r * 0.4} ${-r * 0.42} ${-r} 0 ${-r * 0.92}C${r * 0.42} ${-r} ${r * 0.62} ${-r * 0.4} 0 0Z`;
  for (let i = 0; i < 5; i++) k.put(0, 0, (i * TAU) / 5, 1, () => k.shape(petal, colour, 1.9, 1.1));
  for (let i = 0; i < 6; i++) k.dot(cos(i) * r * 0.24, sin(i) * r * 0.24, 1.5, heart);
}

/** A carp of a given length, swimming to the right along a wave. */
export function carp(k: Ink, t: number, length: number, colour = BRIGHT) {
  const L = length;
  const n = 16;
  const x = (i: number) => L * (0.5 - i / n);
  const y = (i: number) => sin(t * 7 - i * 0.42) * (i / n) ** 1.4 * L * 0.13;
  const r = (i: number) => L * 0.17 * sin(PI * clamp(0.1 + 0.86 * (i / n)) ** 0.72);
  const xe = x(n);
  const ye = y(n);
  const q = sin(t * 7 - 8) * L * 0.1;
  const tail = new Path2D();
  tail.moveTo(xe + L * 0.05, ye);
  tail.bezierCurveTo(
    xe - L * 0.08,
    ye - L * 0.08,
    xe - L * 0.16,
    ye - L * 0.24 + q,
    xe - L * 0.3,
    ye - L * 0.22 + q,
  );
  tail.bezierCurveTo(
    xe - L * 0.2,
    ye - L * 0.06 + q,
    xe - L * 0.2,
    ye + L * 0.06 + q,
    xe - L * 0.3,
    ye + L * 0.2 + q,
  );
  tail.bezierCurveTo(
    xe - L * 0.14,
    ye + L * 0.2 + q,
    xe - L * 0.06,
    ye + L * 0.08,
    xe + L * 0.05,
    ye,
  );
  k.shape(tail, GOLD);
  const back = new Path2D();
  back.moveTo(x(4), y(4) - r(4) + 3);
  back.bezierCurveTo(x(6), y(6) - L * 0.32, x(9), y(9) - L * 0.27, x(11), y(11) - r(11) + 3);
  back.closePath();
  k.shape(back, GOLD, 2.8);

  const body = new Path2D();
  for (let i = 0; i <= n; i++) body.lineTo(x(i), y(i) - r(i));
  for (let i = n; i >= 0; i--) body.lineTo(x(i), y(i) + r(i));
  body.closePath();
  k.shape(body, colour, 3.2);
  k.c.save();
  k.c.clip(body);
  const scales = new Path2D();
  const sr = L * 0.034;
  for (let i = 5; i < 15; i++)
    for (let row = -2; row <= 2; row++) {
      const sx = x(i + (row & 1) / 2);
      const sy = y(i) + row * sr * 1.7;
      scales.moveTo(sx, sy - sr);
      scales.arc(sx, sy, sr, -PI / 2, PI / 2, true);
    }
  k.line(scales, INK, 1.7);
  k.c.restore();

  const gill = new Path2D();
  gill.moveTo(x(3.6), y(3) - r(3) + 3);
  gill.quadraticCurveTo(x(5), y(4), x(3.6), y(3) + r(3) - 3);
  k.line(gill, INK, 2.6);
  const fin = new Path2D();
  fin.moveTo(x(5), y(5) + r(5) * 0.5);
  fin.bezierCurveTo(x(6), y(6) + L * 0.27, x(8), y(8) + L * 0.25, x(8), y(7) + r(7) * 0.7);
  fin.closePath();
  k.shape(fin, GOLD, 2.6);
  k.circle(x(1.9), y(1) - r(2) * 0.35, L * 0.032, PAPER, 2.4);
  k.dot(x(1.8), y(1) - r(2) * 0.35, L * 0.015, INK);
  const barbels = new Path2D();
  barbels.moveTo(x(0) + 2, r(0) * 0.6);
  barbels.quadraticCurveTo(
    x(0) + 2 + L * 0.05,
    r(0) * 0.6 + L * 0.02,
    x(0) + 2 + L * 0.05,
    r(0) * 0.6 + L * 0.1,
  );
  barbels.moveTo(x(0.6), r(1) * 0.8);
  barbels.quadraticCurveTo(x(0.6) + L * 0.02, r(1) * 0.8 + L * 0.04, x(0.6), r(1) * 0.8 + L * 0.1);
  k.line(barbels, INK, 2.6);
}

/**
 * The national flag as the law describes it: 2:3, a yellow five-pointed star in the middle whose
 * radius is a fifth of the length. It only ripples; it is never stretched or covered.
 */
let flagImage: HTMLCanvasElement | null = null;
function flat() {
  if (flagImage) return flagImage;
  flagImage = document.createElement("canvas");
  flagImage.width = 600;
  flagImage.height = 400;
  const c = flagImage.getContext("2d");
  if (!c) return flagImage;
  c.fillStyle = FLAG_RED;
  c.fillRect(0, 0, 600, 400);
  c.fillStyle = FLAG_YELLOW;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -PI / 2 + (i * PI) / 5;
    const r = i % 2 ? 120 * 0.381966 : 120;
    c.lineTo(300 + cos(a) * r, 200 + sin(a) * r);
  }
  c.fill();
  return flagImage;
}
export function flag(k: Ink, t: number, width: number, ripple: number, outline: number) {
  const { c } = k;
  const image = flat();
  const step = width > 200 ? 4 : 2;
  const n = round(width / step);
  const w = n * step;
  const h = (w * 2) / 3;
  const y = (u: number) => sin(t * 4.4 - u * 8) * w * ripple * u ** 0.7;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    c.drawImage(image, (i * 600) / n, 0, 600 / n, 400, i * step, y(u), step + 0.8, h);
    const shade = cos(t * 4.4 - u * 8) * 0.17 * min(1, u * 3);
    c.fillStyle = shade > 0 ? `rgba(60,0,0,${shade})` : `rgba(255,220,170,${-shade * 0.8})`;
    c.fillRect(i * step, y(u), step, h);
  }
  const edge = new Path2D();
  for (let i = 0; i <= n; i++) edge.lineTo(i * step, y(i / n));
  for (let i = n; i >= 0; i--) edge.lineTo(i * step, y(i / n) + h);
  edge.closePath();
  k.line(edge, INK, outline);
}

/** A burst of fireworks, `a` from 0 to 1. */
export function firework(
  k: Ink,
  x: number,
  y: number,
  radius: number,
  a: number,
  colour: string,
  s: number,
  seed: number,
) {
  if (a <= 0 || a >= 1) return;
  const out = radius * (1 - (1 - clamp(a * 1.5)) ** 3);
  const inner = radius * (1 - (1 - clamp(a * 1.5 - 0.42)) ** 3);
  const drop = a * a * radius * 0.35;
  k.alpha((1 - a) * 2.4, () => {
    for (let i = 0; i < 14; i++) {
      const g = (i / 14) * TAU + noise(i + seed) * 0.22;
      const d = 0.82 + noise(i * 3 + seed) * 0.25;
      const ray = new Path2D();
      ray.moveTo(x + cos(g) * inner * d, y + sin(g) * inner * d + drop * 0.6);
      ray.quadraticCurveTo(
        x + cos(g) * (inner + out) * 0.5 * d,
        y + sin(g) * (inner + out) * 0.5 * d + drop * 0.5,
        x + cos(g) * out * d,
        y + sin(g) * out * d + drop,
      );
      k.line(ray, i % 2 ? colour : PAPER, (i % 2 ? 5.5 : 2.6) * s);
      if (a > 0.3)
        k.dot(x + cos(g + 0.2) * out * 0.62, y + sin(g + 0.2) * out * 0.62 + drop, 2.6 * s, colour);
    }
  });
}
