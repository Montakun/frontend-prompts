import {
  BRIGHT,
  easeInOut,
  easeOut,
  FLAG_RED,
  GOLD,
  INK,
  type Ink,
  LEAF,
  lerp,
  noise,
  PAPER,
  PINK,
  SKIN,
  span,
  TAU,
  TEAL,
  WOOD,
} from "../ink";
import type { Scene } from "../scene";
import { carp, cloud } from "../shapes";

const { sin, cos, abs, min, PI } = Math;
const OPENING = 10;
const NIGHT = "#0d1730";
const GLOW = "#ffd75e";

function starLantern(k: Ink, r: number) {
  k.alpha(0.16, () => {
    k.dot(0, 0, r * 2, GLOW);
    k.dot(0, 0, r * 1.5, GLOW);
  });
  k.ring(0, 0, r * 1.06, 4);
  const star = new Path2D();
  const ribs = new Path2D();
  for (let i = 0; i < 10; i++) {
    const a = -PI / 2 + (i * PI) / 5;
    const q = (i % 2 ? 0.42 : 1.04) * r;
    star.lineTo(cos(a) * q, sin(a) * q);
    if (i % 2) continue;
    ribs.moveTo(0, 0);
    ribs.lineTo(cos(a) * q, sin(a) * q);
  }
  star.closePath();
  k.shape(star, FLAG_RED, 2.8);
  for (let i = 0; i < 5; i++)
    k.put(0, 0, -PI / 2 + (i * TAU) / 5, 1, () =>
      k.fill(`M0 0L${r * 0.36} ${-r * 0.24}L${r * 0.96} 0Z`, i % 2 ? GOLD : LEAF),
    );
  k.line(ribs, INK, 1.6);
  k.line(star, INK, 2.6);
  k.circle(0, 0, r * 0.2, "#ffe27a", 2.2);
  for (const x of [-0.6, 0.6]) k.line(`M${x * r} ${r * 0.82}q4 ${r * 0.2} -1 ${r * 0.42}`, GOLD, 3);
}

function roundLantern(k: Ink, r: number) {
  k.alpha(0.16, () => k.dot(0, 0, r * 1.9, GLOW));
  k.shape(
    `M${-r * 0.4} ${-r}H${r * 0.4}C${r * 1.4} ${-r * 0.6} ${r * 1.4} ${r * 0.6} ${r * 0.4} ${r}H${-r * 0.4}C${-r * 1.4} ${r * 0.6} ${-r * 1.4} ${-r * 0.6} ${-r * 0.4} ${-r}Z`,
    BRIGHT,
    2.8,
  );
  k.line(
    `M0 ${-r}V${r}M${-r * 0.36} ${-r}C${-r * 0.9} ${-r * 0.4} ${-r * 0.9} ${r * 0.4} ${-r * 0.36} ${r}M${r * 0.36} ${-r}C${r * 0.9} ${-r * 0.4} ${r * 0.9} ${r * 0.4} ${r * 0.36} ${r}`,
    INK,
    1.8,
  );
  const caps = new Path2D();
  caps.rect(-r * 0.5, -r - 5, r, 7);
  caps.rect(-r * 0.5, r - 2, r, 7);
  k.shape(caps, GOLD, 2);
  k.line(`M-6 ${r + 5}V${r * 1.7}M0 ${r + 5}V${r * 1.85}M6 ${r + 5}V${r * 1.7}`, GOLD, 2.4);
}

const CHILDREN = [
  { shirt: BRIGHT, lantern: "star" },
  { shirt: TEAL, lantern: "carp" },
  { shirt: GOLD, lantern: "round" },
  { shirt: PINK, lantern: "star" },
] as const;

function child(k: Ink, t: number, i: number, { shirt, lantern }: (typeof CHILDREN)[number]) {
  const f = t * 8 + i * 1.7;
  k.c.translate(0, -abs(sin(f)) * 4);
  for (const [phase, colour] of [
    [0, "#26365c"],
    [PI, "#33477a"],
  ] as const) {
    const a = sin(f + phase) * 0.55;
    const p = new Path2D();
    p.moveTo(0, -32);
    p.lineTo(sin(a) * 30, -32 + cos(a) * 30);
    p.lineTo(sin(a) * 30 + 7, -32 + cos(a) * 30);
    k.line(p, INK, 13);
    k.line(p, colour, 8);
  }
  k.shape("M-15 -30C-16 -56 -10 -66 0 -66C10 -66 16 -56 15 -30Z", shirt, 2.8);
  k.line("M4 -54L26 -60", INK, 10);
  k.line("M4 -54L26 -60", shirt, 5.5);
  k.line("M26 -56L46 -104", INK, 5);
  k.line("M26 -56L46 -104", WOOD, 2.4);
  k.circle(0, -82, 19, SKIN, 2.8);
  k.shape(
    i % 2
      ? "M-19 -82C-22 -106 20 -108 19 -86C8 -92 -6 -92 -19 -82Z"
      : "M-19 -80C-28 -76 -26 -88 -20 -94C-14 -108 20 -106 19 -86C10 -94 -8 -96 -19 -80Z",
    INK,
    1.5,
  );
  k.dot(7, -81, 2.2, INK);
  k.dot(15, -81, 2.2, INK);
  k.line("M7 -74Q11 -70 15 -74", INK, 2.2);
  k.dot(3, -75, 3, "#e79a80");
  k.put(46, -104, 0, 1, () => {
    k.line("M0 0V14", INK, 1.6);
    k.put(0, lantern === "carp" ? 28 : 38, sin(t * 4 + i) * 0.14, 1, () => {
      if (lantern === "star") starLantern(k, 25);
      else if (lantern === "round") roundLantern(k, 20);
      else {
        k.alpha(0.16, () => k.dot(0, 0, 46, GLOW));
        carp(k, t * 0.5, 72);
      }
    });
  });
}

/** Two dancers under one lion. */
function lion(k: Ink, t: number) {
  const f = t * 8;
  const up = abs(sin(f)) * 9;
  for (const [x, phase] of [
    [-96, 0],
    [-82, PI],
    [4, 1],
    [18, 4],
  ] as const) {
    const a = sin(f + phase) * 0.5;
    const p = new Path2D();
    p.moveTo(x, -30);
    p.lineTo(x + sin(a) * 28, -30 + cos(a) * 28);
    p.lineTo(x + sin(a) * 28 + 8, -30 + cos(a) * 28);
    k.line(p, INK, 14);
    k.line(p, GOLD, 9);
  }
  const b = sin(f) * 4;
  k.shape(
    `M-122 -34C-128 ${-82 - b} -86 ${-96 - b} -52 ${-82 + b}C-24 ${-74 + b} 0 ${-92 - up} 26 ${-88 - up}L30 -34C10 -22 0 -40 -14 -30C-30 -20 -44 -40 -60 -30C-78 -20 -96 -42 -122 -34Z`,
    BRIGHT,
  );
  k.line(
    `M-100 ${-84 - b}C-94 -60 -100 -44 -104 -38M-62 ${-84 + b}C-56 -60 -62 -44 -66 -34M-20 -78C-14 -56 -18 -42 -22 -34`,
    GOLD,
    5,
  );
  k.shape("M-120 -54C-146 -74 -138 -96 -128 -92C-130 -82 -122 -74 -112 -66Z", PAPER, 2.6);
  k.put(48, -76 - up, sin(f) * 0.13, 1, () => {
    for (let i = 0; i < 11; i++)
      k.put(0, 0, PI * 0.62 + i * 0.26, 1, () =>
        k.shape("M38 -9C54 -8 62 0 60 4C52 8 44 9 38 9Z", PAPER, 2.2),
      );
    k.shape(
      "M-40 6C-46 -34 -18 -50 6 -48C36 -48 50 -24 46 2C44 12 30 14 18 12H-20C-32 14 -38 14 -40 6Z",
      FLAG_RED,
    );
    k.shape("M2 -46C-2 -62 6 -70 12 -68C10 -60 14 -52 14 -46Z", GOLD, 2.6);
    const m = 6 + abs(sin(f * 0.5)) * 14;
    k.shape(
      `M-22 14H38C40 ${20 + m} 28 ${26 + m} 8 ${26 + m}C-10 ${26 + m} -22 ${20 + m} -22 14Z`,
      "#7e1f0e",
      2.8,
    );
    k.line("M-16 16H34", PAPER, 6);
    k.line(`M-14 ${24 + m}l-3 14M-2 ${26 + m}l-1 16M10 ${26 + m}l1 16M22 ${24 + m}l3 14`, PAPER, 4);
    for (const x of [-10, 26]) {
      k.circle(x, -16, 13, PAPER, 2.8);
      k.dot(x + 4, -14, 5.5, INK);
      k.put(x, 0, 0, 1, () =>
        k.shape("M-16 -28C-6 -40 8 -38 16 -28C6 -31 -6 -31 -16 -28Z", LEAF, 2.2),
      );
    }
    k.circle(10, 2, 8, GOLD, 2.4);
  });
}

/** The moon with the banyan tree and the jade rabbit. */
function moon(k: Ink, x: number, y: number, r: number) {
  const { c } = k;
  const shade = "#d8bc78";
  k.dot(x, y, r * 1.16, "#22335a");
  k.dot(x, y, r + 3, NIGHT);
  k.dot(x, y, r, "#fbe9b0");
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  c.translate(x, y);
  c.scale(r / 100, r / 100);
  k.fill("M-110 62C-60 44 20 54 110 40V120H-110Z", shade);
  k.fill("M36 60C40 30 34 12 28 -4L38 2L42 -20L50 0L60 -10C52 14 54 40 60 58Z", shade);
  k.dot(20, -22, 24, shade);
  k.dot(48, -36, 27, shade);
  k.dot(74, -18, 22, shade);
  k.dot(40, -8, 18, shade);
  k.fill(
    "M-46 56C-54 40 -40 26 -28 32C-22 22 -8 26 -8 36C-8 42 -14 44 -18 44C-16 50 -18 56 -20 58ZM-24 28C-34 10 -32 -2 -26 0C-20 4 -18 16 -18 26ZM-16 26C-18 8 -10 -2 -6 2C-4 8 -8 20 -10 28Z",
    shade,
  );
  k.line("M-2 58V46M-8 46H4", "#b8975a", 5);
  c.restore();
}

const HANGING = [
  { x: 0.12, drop: 46, star: true },
  { x: 0.47, drop: 30, star: false },
  { x: 0.83, drop: 58, star: true },
];

/** Mid-Autumn: children with lanterns and a lion under the moon; lanterns stay on the page. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  covers: true,
  start:
    () =>
    ({ k, t, pose, w, h, s, phone, header }) => {
      const night = easeOut(span(t, 0, 0.8)) * (1 - easeInOut(span(t, 8.6, 9.8)));
      k.alpha(night * 0.95, () => {
        k.c.fillStyle = "#16233f";
        k.c.fillRect(0, 0, w, h);
      });
      k.alpha(night, () => {
        for (let i = 0; i < 46; i++)
          k.dot(noise(i) * w, noise(i + 40) * h * 0.7, 1 + noise(i * 3) * 1.4, "#f4ecdd");
        const r = min(w, h) * 0.25;
        moon(k, w * (phone ? 0.6 : 0.68), lerp(h + r, h * 0.36, easeOut(span(t, 0.3, 2.6))), r);
        k.at(w * 0.24 - t * 9, h * 0.2, 0, s * 0.95, () => cloud(k, "#3b4f7d"), -1);
        k.at(w * 0.92 + t * 9, h * 0.5, 0, s * 0.95, () => cloud(k, "#3b4f7d"));

        // On phones the street runs above the tab bar.
        const street = h - (phone ? 78 : 26 * s);
        k.c.fillStyle = NIGHT;
        k.c.fillRect(0, street - 2, w, h);
        const front = lerp(-60, w + 780 * s, span(t, 1.2, 9.6));
        CHILDREN.forEach((c, i) =>
          k.at(front - (i > 1 ? 330 : 40) * s - i * 108 * s, street, 0, s * 1.06, () =>
            child(k, pose, i, c),
          ),
        );
        k.at(front - 250 * s, street, 0, s * 1.16, () => lion(k, pose));
      });

      const hung = easeOut(span(t, 8.8, 9.9));
      if (hung <= 0) return;
      HANGING.forEach(({ x, drop, star }, i) => {
        if (phone && !star) return;
        k.put(w * x, header, sin(t * 1.3 + i) * 0.08, 1, () => {
          const y = drop * hung * s + 10;
          k.line(new Path2D(`M0 0V${y - 20 * hung * s}`), INK, 2);
          k.put(0, y, 0, s * hung, () => (star ? starLantern(k, 27) : roundLantern(k, 20)));
        });
      });
    },
};
