import type { FestiveId } from "./calendar";
import { clamp, Ink } from "./ink";
import type { Ledge, Scene } from "./scene";

/** One file per effect, so that a visit downloads only the drawings of the day. */
const SCENES: Record<FestiveId, () => Promise<{ scene: Scene }>> = {
  noel: () => import("./scenes/noel"),
  nammoi: () => import("./scenes/nammoi"),
  tao: () => import("./scenes/tao"),
  tet: () => import("./scenes/tet"),
  xuan: () => import("./scenes/xuan"),
  phunu: () => import("./scenes/phunu"),
  gioto: () => import("./scenes/gioto"),
  thongnhat: () => import("./scenes/thongnhat"),
  ha: () => import("./scenes/ha"),
  thieunhi: () => import("./scenes/thieunhi"),
  thu: () => import("./scenes/thu"),
  quockhanh: () => import("./scenes/quockhanh"),
  trungthu: () => import("./scenes/trungthu"),
  dong: () => import("./scenes/dong"),
  nhagiao: () => import("./scenes/nhagiao"),
  vanhoa: () => import("./scenes/vanhoa"),
};
export const loadScene = (id: FestiveId) => SCENES[id]().then((m) => m.scene);

/** Seconds a skipped opening takes to go. */
const EXIT = 0.33;

/** Runs a scene on a canvas that covers the window: the opening, then the quiet part. */
export function startScene(
  canvas: HTMLCanvasElement,
  scene: Scene,
  { opening, day, onOpeningEnd }: { opening: boolean; day: string; onOpeningEnd: () => void },
) {
  const c = canvas.getContext("2d");
  if (!c) return null;
  const k = new Ink(c);
  const draw = scene.start();
  let w = 0;
  let h = 0;
  let s = 1;
  let t = opening ? 0 : scene.opening;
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
    s = clamp(Math.min(w / 1000, h / 640) * (phone ? 1.55 : 1), 0.5, 1.15);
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
  const topOf = (at: Ledge[], kind: string) =>
    at.find(({ el }) => el instanceof HTMLElement && el.dataset.ledge === kind)?.y;
  const handOfMoc = (): [number, number] => {
    const r = document.querySelector(".ask-launcher svg")?.getBoundingClientRect();
    return r?.width ? [r.left + r.width * 0.91, r.top + r.height * 0.51] : [w - 40, h - 100];
  };

  const tick = (now: number) => {
    // A tab that comes back must not jump ahead.
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    t += dt;
    k.time += dt;
    lookAgain -= dt;
    let leaving = skippedAt === null ? 0 : clamp((t - skippedAt) / EXIT);
    if (leaving === 1) {
      t = Math.max(t, scene.opening);
      skippedAt = null;
      leaving = 0;
    }
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (t >= scene.opening) {
      if (!ended) {
        ended = true;
        onOpeningEnd();
      }
      if (!scene.ambient) return;
    }
    frame = requestAnimationFrame(tick);
    resize();
    if (lookAgain <= 0) {
      findLedges();
      lookAgain = 1;
    }
    const at = measure();
    const phone = w < 640;
    const ticker = topOf(at, "ticker");
    c.save();
    if (!scene.ownExit) c.globalAlpha = 1 - leaving;
    draw({
      k,
      t,
      dt,
      pose: Math.floor(t * 12) / 12,
      w,
      h,
      s,
      phone,
      area: clamp((w * h) / 620_000, 0.42, 1.2),
      ledges: at,
      header: topOf(at, "header") ?? 0,
      // The tab bar of phones is 68px high.
      ground:
        ticker !== undefined && ticker > h * 0.5 && ticker < h - 10 ? ticker : h - (phone ? 72 : 8),
      hand: handOfMoc(),
      leaving,
      day,
    });
    c.restore();
  };

  frame = requestAnimationFrame(tick);
  return {
    skip: () => {
      if (t < scene.opening) skippedAt ??= t;
    },
    stop: () => {
      cancelAnimationFrame(frame);
      c.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
