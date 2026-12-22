import { type Ink, lerp } from "./ink";

const { sin, cos, PI, min, max, floor, random } = Math;
const EDGE = "#8fa9b2";
/** Width of one step of a snow heap, in px. */
const STEP = 6;
const HEAP_MAX = 15;

/** Something snow lies on: the top edge of a picture, or the bottom edge of the header. */
export interface Ledge {
  el: Element;
  x: number;
  y: number;
  width: number;
  /** Tilt in radians. */
  tilt: number;
  /** How likely a flake is to stay when it meets the edge. */
  catches: number;
}
interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number;
  turn: number;
  spin: number;
  sway: number;
  phase: number;
  age: number;
}

export class Snow {
  private flakes: Flake[] = [];
  /** Heaps belong to the element, so they scroll with it. */
  private heaps = new WeakMap<Element, Float32Array>();

  private heap(l: Ledge) {
    const n = max(4, Math.ceil(l.width / STEP)) + 1;
    let h = this.heaps.get(l.el);
    if (h?.length !== n) {
      h = new Float32Array(n);
      this.heaps.set(l.el, h);
    }
    return h;
  }

  step(dt: number, target: number, w: number, h: number, s: number, ledges: Ledge[]) {
    for (let i = this.flakes.length; i < target && random() < 21 * dt; i++) {
      const size = random();
      this.flakes.push({
        x: lerp(-0.1, 1.05, random()) * w,
        y: lerp(-60, -14, random()),
        size,
        speed: lerp(38, 92, size) * s,
        turn: random() * PI,
        spin: random() - 0.5,
        sway: lerp(1, 2.8, random()),
        phase: random() * 6,
        age: 0,
      });
    }
    this.flakes = this.flakes.filter((f) => {
      f.age += dt;
      const before = f.y;
      f.y += f.speed * dt;
      f.x += (sin(f.age * f.sway + f.phase) * 18 + 10) * dt;
      f.turn += f.spin * dt;
      return f.y < h + 20 && f.x < w + 40 && !ledges.some((l) => this.lands(f, before, l));
    });
  }

  private lands(f: Flake, before: number, l: Ledge): boolean {
    const u = (f.x - l.x) / cos(l.tilt);
    if (u < 2 || u > l.width - 2) return false;
    const heap = this.heap(l);
    const at = floor(u / STEP);
    const top = l.y + sin(l.tilt) * u - (heap[at] ?? 0);
    if (before > top + 1 || f.y < top) return false;
    // One draw per meeting: a flake that slips past goes on falling below the edge.
    if (random() > l.catches) {
      f.y = max(f.y, l.y + sin(l.tilt) * u + 2);
      return false;
    }
    for (let j = -3; j <= 3; j++) {
      const q = at + j;
      if (q < 0 || q >= heap.length) continue;
      const slope = min(1, min(q + 1, heap.length - q) / 4);
      const limit = (HEAP_MAX + sin(q * 0.55) * 3) * slope;
      heap[q] = min(limit, (heap[q] ?? 0) + 0.62 * (1 - Math.abs(j) / 4) * lerp(2, 4.6, f.size));
    }
    return true;
  }

  drawHeaps(k: Ink, ledges: Ledge[]) {
    for (const l of ledges) {
      const heap = this.heap(l);
      if (!heap.some((v) => v > 0.6)) continue;
      const p = new Path2D();
      p.moveTo(0, 1.5);
      heap.forEach((v, i) => {
        const x = min(l.width, i * STEP);
        const next = heap[i + 1] ?? v;
        p.quadraticCurveTo(x, -v, min(l.width, x + STEP / 2), -(v + next) / 2);
      });
      p.lineTo(l.width, 1.5);
      p.closePath();
      k.c.save();
      k.c.translate(l.x, l.y);
      k.c.rotate(l.tilt);
      k.c.fillStyle = "#fff";
      k.c.fill(p);
      k.line(p, EDGE, 1.4);
      k.c.restore();
    }
  }

  drawFlakes(k: Ink, s: number) {
    const { c } = k;
    for (const f of this.flakes) {
      if (f.size <= 0.86) {
        const r = lerp(2, 4.6, f.size) * lerp(0.8, 1, s);
        k.dot(f.x + 0.7, f.y + 0.9, r, EDGE);
        k.dot(f.x, f.y, r, "#fff");
        continue;
      }
      const star = new Path2D();
      const r = 7 * lerp(0.75, 1, s);
      for (let i = 0; i < 3; i++) {
        const a = f.turn + (i * PI) / 3;
        star.moveTo(f.x + cos(a) * r, f.y + sin(a) * r);
        star.lineTo(f.x - cos(a) * r, f.y - sin(a) * r);
      }
      c.lineCap = "round";
      k.line(star, EDGE, 4.4);
      k.line(star, "#fff", 2.4);
    }
  }
}
