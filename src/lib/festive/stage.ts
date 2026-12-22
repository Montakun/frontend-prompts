import { clamp, Ink } from "./ink";
import { drawNoel, NOEL_OPENING } from "./noel";
import { Snow, type Ledge } from "./snow";

/**
 * Runs the Christmas effect on a canvas that covers the window: the opening (Santa crosses,
 * snow falls thick), then light snow. Loaded on demand, no library, no images.
 */
export function startNoel(
  canvas: HTMLCanvasElement,
  { opening, onOpeningEnd }: { opening: boolean; onOpeningEnd: () => void },
) {
  const c = canvas.getContext("2d");
  if (!c) return null;
  const ink = new Ink(c);
  const snow = new Snow();
  let w = 0;
  let h = 0;
  let scale = 1;
  let t = opening ? 0 : NOEL_OPENING;
  let skippedAt: number | null = null;
  let ended = !opening;
  let ledges: { el: HTMLElement; tilt: number; bottom: boolean; catches: number }[] = [];
  let lookAgain = 0;
  let last = performance.now();
  let frame = 0;

  const resize = () => {
    if (canvas.clientWidth === w && canvas.clientHeight === h) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const phone = w < 640;
    const dpr = Math.min(phone ? 1.5 : 2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineCap = c.lineJoin = "round";
    scale = clamp(Math.min(w / 1000, h / 640) * (phone ? 1.55 : 1), 0.5, 1.15);
  };

  /** The header, the ticker, the pictures in view and the line above the footer. Read once a second: the feed grows. */
  const findLedges = () => {
    const visible = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < h;
    };
    ledges = [...document.querySelectorAll<HTMLElement>("[data-ledge], .masonry .card")]
      .filter(visible)
      .slice(0, 24)
      .map((el) => {
        const kind = el.dataset.ledge;
        return {
          el,
          tilt: (Number(el.dataset.ledgeTilt ?? 0) * Math.PI) / 180,
          bottom: kind === "header",
          catches: kind === "header" ? 0.16 : kind === "ticker" ? 0.7 : 0.9,
        };
      });
  };
  const measure = (): Ledge[] =>
    ledges.flatMap(({ el, tilt, bottom, catches }) => {
      const r = el.getBoundingClientRect();
      if (!el.isConnected || !r.width) return [];
      const width = el.offsetWidth;
      const cx = r.left + r.width / 2;
      if (bottom) return [{ el, x: cx - width / 2, y: r.bottom, width, tilt: 0, catches }];
      const half = el.offsetHeight / 2;
      const cy = r.top + r.height / 2;
      return [
        {
          el,
          x: cx - (width / 2) * Math.cos(tilt) + half * Math.sin(tilt),
          y: cy - (width / 2) * Math.sin(tilt) - half * Math.cos(tilt),
          width,
          tilt,
          catches,
        },
      ];
    });

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // A tab that comes back must not jump ahead.
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    t += dt;
    ink.time += dt;
    lookAgain -= dt;
    resize();
    if (lookAgain <= 0) {
      findLedges();
      lookAgain = 1;
    }
    const at = measure();
    const area = clamp((w * h) / 620_000, 0.42, 1.2);
    c.clearRect(0, 0, w, h);
    snow.step(dt, (t < NOEL_OPENING ? 190 : 56) * area, w, h, scale, at);
    snow.drawHeaps(ink, at);
    snow.drawFlakes(ink, scale);
    if (t >= NOEL_OPENING) {
      if (!ended) {
        ended = true;
        onOpeningEnd();
      }
      return;
    }
    // Skipped: the team climbs out of sight in a third of a second.
    const climbed = skippedAt === null ? 0 : (t - skippedAt) * 3;
    if (climbed >= 1) {
      t = NOEL_OPENING;
      return;
    }
    c.save();
    c.translate(0, -climbed * h * 0.8);
    drawNoel(ink, t, w, h, scale, w < 640);
    c.restore();
  };

  frame = requestAnimationFrame(tick);
  return {
    skip: () => {
      skippedAt ??= t;
    },
    stop: () => {
      cancelAnimationFrame(frame);
      c.clearRect(0, 0, w, h);
    },
  };
}
