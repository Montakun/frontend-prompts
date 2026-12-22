import { GOLD, INK, type Ink, lerp, PINK, pick, TAU } from "./ink";
import type { Frame, Ledge } from "./scene";

const { sin, cos, PI, min, abs, random } = Math;

type Draw = (k: Ink, colour: string) => void;
const KINDS = {
  peach: (k) => k.shape("M0 6C-8 0 -6 -8 0 -7C6 -8 8 0 0 6Z", PINK, 1.4, 1),
  apricot: (k) => k.shape("M0 6C-8 2 -7 -7 0 -6C7 -7 8 2 0 6Z", GOLD, 1.4, 1),
  flame: (k) => {
    k.shape("M0 9C-10 2 -9 -8 -3 -8C0 -12 4 -8 6 -7C10 -4 7 4 0 9Z", "#e0301e", 1.5, 1);
    k.line("M0 8L0 -3", "#f7c948", 1.4);
  },
  // Bàng (tropical almond) and sấu, the leaves of Hà Nội streets.
  almond: (k, colour) => {
    k.shape("M0 18C-16 8 -16 -10 0 -16C16 -10 16 8 0 18Z", colour, 1.8, 1.4);
    k.line("M0 22V-12M0 6L-8 -2M0 6L8 -2M0 -3L-6 -9M0 -3L6 -9", INK, 1.2);
  },
  dracontomelon: (k, colour) => {
    k.shape("M0 14C-7 6 -6 -8 0 -14C6 -8 7 6 0 14Z", colour, 1.6, 1.2);
    k.line("M0 17V-9", INK, 1.1);
  },
  confetti: (k, colour) => {
    k.c.fillStyle = colour;
    k.c.fillRect(-3, -8, 6, 16);
  },
} satisfies Record<string, Draw>;
type Kind = keyof typeof KINDS;

export interface FallingSpec {
  kinds: readonly [Kind, ...Kind[]];
  colours?: readonly [string, ...string[]];
  /** Slowest and fastest, px a second. */
  speed: readonly [number, number];
  /** How far they swing sideways. */
  sway: number;
  /** How many may lie on one edge; 0 = they fall past. */
  rest: number;
  spin?: number;
}
interface Piece {
  kind: Kind;
  colour: string;
  x: number;
  y: number;
  scale: number;
  speed: number;
  turn: number;
  spin: number;
  sway: number;
  phase: number;
  age: number;
}
interface Resting {
  piece: Piece;
  u: number;
  turn: number;
}

/** Petals, leaves or confetti that fall and may come to rest on the edges of the page. */
export class Falling {
  private pieces: Piece[] = [];
  /** They belong to the element, so they scroll with it. */
  private resting = new WeakMap<Element, Resting[]>();
  constructor(private readonly spec: FallingSpec) {}

  step({ dt, w, h, s, area, ledges }: Frame, count: number, wind = 10) {
    const { kinds, colours = [INK], speed, sway, rest, spin = 1 } = this.spec;
    for (let i = this.pieces.length; i < count * area && random() < 21 * dt; i++) {
      const size = random();
      this.pieces.push({
        kind: pick(kinds, random() * kinds.length),
        colour: pick(colours, random() * colours.length),
        x: lerp(-0.1, 1.05, random()) * w,
        y: lerp(-60, -14, random()),
        scale: lerp(0.65, 1.1, size) * lerp(0.75, 1, s),
        speed: lerp(speed[0], speed[1], size) * s,
        turn: random() * TAU,
        spin: lerp(-1.6, 1.6, random()) * spin,
        sway: lerp(0.5, 1.4, random()),
        phase: random() * TAU,
        age: 0,
      });
    }
    this.pieces = this.pieces.filter((p) => {
      p.age += dt;
      const before = p.y;
      p.y += p.speed * dt;
      p.x += (sin(p.age * p.sway * 2 + p.phase) * sway + wind) * dt;
      p.turn += p.spin * dt;
      if (p.y > h + 30 || p.x < -80 || p.x > w + 80) return false;
      return !rest || !ledges.some((l) => this.lands(p, before, l));
    });
  }

  private lands(p: Piece, before: number, l: Ledge) {
    const u = (p.x - l.x) / cos(l.tilt);
    const y = l.y + sin(l.tilt) * u;
    if (u < 2 || u > l.width - 2 || before > y || p.y < y || random() > l.catches * 0.55)
      return false;
    const there = this.resting.get(l.el) ?? [];
    if (there.length >= min(this.spec.rest, l.width / 22)) return false;
    there.push({ piece: p, u, turn: random() - 0.5 + (random() < 0.5 ? PI / 2 : -PI / 2) });
    this.resting.set(l.el, there);
    return true;
  }

  draw(k: Ink, ledges: Ledge[]) {
    const { c } = k;
    const one = (p: Piece, x: number, y: number, turn: number, flat: number) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(p.scale, p.scale * flat);
      KINDS[p.kind](k, p.colour);
      c.restore();
    };
    for (const l of ledges)
      for (const { piece, u, turn } of this.resting.get(l.el) ?? [])
        k.put(l.x, l.y, l.tilt, 1, () => one(piece, u, -3, turn, 0.6));
    for (const p of this.pieces)
      one(p, p.x, p.y, p.turn, 0.45 + 0.55 * abs(cos(p.age * p.sway * 1.7 + p.phase)));
  }
}
