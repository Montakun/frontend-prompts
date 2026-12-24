import type { Scene } from "../scene";
import { BODY, leg } from "../shapes";
import { Snow } from "../snow";
import { clamp, GOLD, INK, type Ink, lerp, PAPER, SKIN, SON, span, TEAL } from "../ink";

const { sin, PI } = Math;

/** Seconds Santa takes to cross, with the presents he drops. */
const OPENING = 9.5;

const ANTLERS =
  "M43 -54C40 -68 32 -72 25 -73M39 -64C41 -72 41 -78 38 -83M48 -55C50 -69 58 -74 65 -75M53 -67C52 -74 54 -80 57 -84";
const RUNNER = "M-60 32H50C70 32 78 18 70 8C65 2 57 6 61 12M-38 16V32M26 16V32";

function reindeer(k: Ink, t: number, lead: boolean) {
  const f = t * 11;
  const near = "#b98555";
  const far = "#94632f";
  leg(k, -24, 4, f + 0.6, far);
  leg(k, 22, 4, f + 3.4, far);
  k.shape("M-34 -10C-44 -16 -44 -6 -36 -2Z", PAPER, 2.4);
  k.shape(BODY, near);
  leg(k, -28, 6, f, near);
  leg(k, 26, 6, f + 2.8, near);
  k.line(ANTLERS, INK, 6);
  k.line(ANTLERS, "#e3c79b", 2.6);
  k.shape(
    "M16 -14C24 -30 30 -44 38 -51C47 -58 63 -53 69 -44C72 -37 64 -33 55 -34C49 -34 46 -22 36 -4C30 2 18 -2 16 -14Z",
    near,
  );
  k.shape("M38 -50C30 -56 26 -52 25 -48C30 -44 36 -45 38 -50Z", near, 2.4);
  k.shape("M22 -26L42 -18L38 -8L17 -15Z", SON, 2.4);
  k.dot(52, -46, 2.6, INK);
  if (lead) k.circle(69, -42, 5.5, "#f2542d", 2.2);
  else k.dot(69, -42, 3.6, INK);
}

function present(k: Ink, box: string, ribbon: string) {
  k.shape("M-13 -11H13V13H-13Z", box, 2.6);
  k.c.fillStyle = ribbon;
  k.c.fillRect(-5, -10, 6, 24);
  k.line("M0 -11C-10 -22 -14 -12 0 -11C10 -22 14 -12 0 -11", INK, 2.4);
}

/** A present floating down under a conical hat. */
function parachute(k: Ink, box: string, ribbon: string) {
  k.line("M-26 -40L-11 -11M26 -40L11 -11", INK, 1.8);
  k.shape("M0 -61L34 -40Q0 -30.5 -34 -40Z", "#e9ddc7", 2.6);
  k.line("M-14.3 -51.6Q0 -46.8 14.3 -51.6M-23.8 -44.4Q0 -38 23.8 -44.4", "#8d8063", 1.4);
  present(k, box, ribbon);
}

function sleigh(k: Ink, t: number) {
  const { c } = k;
  k.line(RUNNER, INK, 8);
  k.line(RUNNER, GOLD, 3.4);
  // The sack, with a bánh mì in it.
  k.shape(
    "M-64 -8C-84 -30 -80 -64 -56 -66C-52 -72 -42 -72 -40 -66C-16 -62 -12 -26 -24 -4Z",
    "#a8743f",
  );
  k.line("M-58 -62C-52 -58 -44 -58 -38 -62", GOLD, 4);
  k.at(-60, -72, -0.5, 1, () => {
    k.shape("M-7 14C-11 -8 -8 -26 0 -30C8 -26 11 -8 7 14Z", "#d99a45", 2.4);
    k.line("M-4 -16L4 -20M-5 -7L5 -11M-5 2L5 -2", INK, 1.8);
  });
  k.at(-38, -74, 0.3, 0.72, () => present(k, TEAL, GOLD));

  k.shape("M-12 -8C-16 -42 -6 -56 10 -56C27 -56 36 -40 33 -8Z", SON);
  k.shape("M-12 -20H34V-11H-12Z", INK, 0);
  k.shape("M6 -22H18V-9H6Z", GOLD, 2);
  k.shape(
    "M-68 -36C-60 -4 -52 14 -30 17H38C54 17 62 4 61 -14L47 -16C45 -7 37 -4 26 -4H-6C-18 -5 -24 -16 -26 -34C-38 -42 -60 -44 -68 -36Z",
    "#7e1f0e",
  );
  k.line("M-54 -26C-48 -6 -42 6 -28 8H36C44 8 50 2 52 -6", GOLD, 2.6);
  // The arm on the reins, then the one that waves.
  c.save();
  c.translate(29, -42);
  c.rotate(-0.2);
  k.shape("M-6 -6L22 6C28 10 22 18 16 15L-8 8Z", SON, 2.8);
  k.circle(23, 11, 6, PAPER, 2.4);
  c.restore();
  c.save();
  c.translate(-4, -46);
  c.rotate(-1.8 + sin(t * 13) * 0.45);
  k.shape("M-6 -6L26 -5C32 -3 31 7 25 7L-6 7Z", SON, 2.8);
  k.circle(29, 1, 7, PAPER, 2.4);
  c.restore();

  k.circle(13, -68, 14, SKIN, 2.8);
  k.shape("M-3 -70C-10 -50 0 -34 14 -34C29 -35 34 -52 28 -70C22 -60 6 -60 -3 -70Z", PAPER, 2.6);
  k.line("M10 -62C14 -58 20 -58 23 -63", INK, 2.2);
  k.circle(18, -67, 3.6, "#e08a6a", 1.6);
  k.dot(11, -73, 2, INK);
  k.dot(23, -73, 2, INK);
  const flop = sin(t * 9) * 6;
  const hat = new Path2D(
    `M-4 -78C-4 -98 10 -104 20 -98C12 -104 -14 ${flop - 104} -30 ${flop - 86}C-20 -92 -8 -90 -4 -78ZM-4 -78C0 -100 22 -106 30 -78Z`,
  );
  k.shape(hat, SON, 2.8);
  k.shape(
    "M-6 -84C4 -88 22 -88 32 -84C35 -78 33 -76 30 -76C20 -79 6 -79 -4 -76C-8 -77 -8 -81 -6 -84Z",
    PAPER,
    2.4,
  );
  k.circle(-31, -85 + flop, 6, PAPER, 2.4);
}

const PRESENTS = [
  { at: 0.3, box: SON, ribbon: GOLD },
  { at: 0.5, box: TEAL, ribbon: PAPER },
  { at: 0.68, box: GOLD, ribbon: SON },
];

/** Santa's sleigh from left to right, `t` seconds into the opening. */
function drawNoel(k: Ink, t: number, w: number, h: number, s: number, phone: boolean) {
  const { c } = k;
  const pose = Math.floor(t * 12) / 12; // twelve drawings a second, like cut-out animation
  const team = phone ? 2 : 3;
  const gap = 142 * s;
  const length = 640 * s;
  const x = lerp(-length * 0.1, w + length, span(t, 0.7, 7.6));
  const y = (q: number) => h * 0.36 - sin((q / w) * PI + 0.5) * h * 0.085 + sin(t * 3) * 3;
  const slope = (q: number) => (y(q + 8) - y(q - 8)) / 16;

  PRESENTS.forEach(({ at, box, ribbon }, i) => {
    const age = t - (0.7 + (6.9 * (at * w + length * 0.72)) / (w + length * 1.1));
    if (age <= 0 || age >= 3.4) return;
    c.globalAlpha = clamp((3.4 - age) * 3);
    k.at(
      at * w + sin(age * 3 + i) * 12,
      y(at * w) + 34 * s + age * age * 6 + age * 118 * s,
      sin(age * 3 + i) * 0.22,
      s * 0.95,
      () => parachute(k, box, ribbon),
    );
    c.globalAlpha = 1;
  });

  const sx = x - team * gap - 30 * s;
  const reins = new Path2D();
  reins.moveTo(sx + 44 * s, y(sx) - 30 * s);
  reins.quadraticCurveTo((x + sx) / 2, y((x + sx) / 2) + 10 * s, x - 22 * s, y(x) - 14 * s);
  k.line(reins, INK, 2.6 * s);
  for (let i = team - 1; i >= 0; i--) {
    const q = x - i * gap - 40 * s;
    k.at(q, y(q) + sin(pose * 11 + i) * 3 * s, slope(q) - 0.04, s, () =>
      reindeer(k, pose + i * 0.09, i === 0),
    );
  }
  k.at(sx, y(sx), slope(sx) + sin(pose * 6) * 0.02, s * 1.12, () => sleigh(k, pose));
}

/** Christmas: Santa crosses while snow falls thick, then light snow that settles on the page. */
export const scene: Scene = {
  opening: OPENING,
  ambient: true,
  ownExit: true,
  start: () => {
    const snow = new Snow();
    return ({ k, t, dt, w, h, s, phone, area, ledges, leaving }) => {
      snow.step(dt, (t < OPENING ? 190 : 56) * area, w, h, s, ledges);
      snow.drawHeaps(k, ledges);
      snow.drawFlakes(k, s);
      if (t >= OPENING) return;
      k.c.save();
      // Skipped: the team climbs out of sight.
      k.c.translate(0, -leaving * h * 0.8);
      drawNoel(k, t, w, h, s, phone);
      k.c.restore();
    };
  },
};
