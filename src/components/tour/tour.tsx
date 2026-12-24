"use client";

import { cx } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { FestiveId } from "@/lib/festive/calendar";
import { findShown, flightPath, placeTour, type Box, type Place } from "@/lib/tour";
import { useReducedMotion } from "@/lib/use-media-query";
import { Moc, type MocPose } from "../ask/moc";

/** `at`: what Mộc shows. The first visible match counts, so each screen size has its own. */
const STEPS = [
  { key: "welcome" },
  { key: "card", at: ".feed article", scroll: true },
  { key: "filters", at: '[data-tour="filters"]', scroll: true },
  { key: "search", at: '[data-tour="search"]' },
  { key: "skills", at: '[data-tour="skills"]' },
  { key: "menu", at: '[data-tour="menu"]' },
  { key: "post", at: '[data-tour="post"]' },
  { key: "home" },
] as const satisfies readonly { key: string; at?: string; scroll?: boolean }[];
type Step = { key: (typeof STEPS)[number]["key"]; at?: string; scroll?: boolean };

/** The sticky header plus some air. */
const TOP = 104;
const RING = 7;

/** Steps whose target is on this page at this screen size (Skills is in the menu below lg). */
const stepsHere = (): Step[] => STEPS.filter((s: Step) => !s.at || findShown(s.at));

/** Outline around the target, cut to the window: a row of chips can be wider than a phone. */
function ringAround(el: Element): Box {
  const r = el.getBoundingClientRect();
  // A row of links is as wide as the page: the outline ends with the last one.
  const end = el.matches("nav") ? el.lastElementChild?.getBoundingClientRect().right : undefined;
  const x = Math.max(4, r.left - RING);
  const y = Math.max(4, r.top - RING);
  return {
    x,
    y,
    w:
      Math.min(document.documentElement.clientWidth - 4, Math.min(r.right, end ?? r.right) + RING) -
      x,
    h: Math.min(window.innerHeight - 4, r.bottom + RING) - y,
  };
}

async function scrollPage(by: number, still: boolean) {
  const most = document.documentElement.scrollHeight - window.innerHeight;
  const top = Math.max(0, Math.min(window.scrollY + by, most));
  if (Math.abs(top - window.scrollY) < 8) return;
  if (!still) {
    const done = new Promise<void>((resolve) => {
      window.addEventListener("scrollend", () => resolve(), { once: true });
      // Safari before 26 has no scrollend.
      setTimeout(resolve, 1_000);
    });
    window.scrollTo({ top, behavior: "smooth" });
    await done;
  }
  // Also when a slow device is not there yet: Mộc must not fly to where the target was.
  if (Math.abs(top - window.scrollY) > 2) window.scrollTo({ top, behavior: "instant" });
}

/**
 * The guided tour for a first visit (Phúc, 2026-12-22): Mộc flies out of the corner, says
 * welcome, then flies to one part of the page after another. Every step waits for Next, or a
 * click anywhere; Skip and Escape end it and Mộc flies home. A modal <dialog>, so the page
 * behind is inert and the focus stays in the bubble.
 */
export default function Tour({
  home,
  costume,
  onEnd,
}: {
  /** Mộc's button in the corner: where the flights start and end. */
  home: () => HTMLElement | null;
  costume: FestiveId | null;
  onEnd: () => void;
}) {
  const t = useTranslations("tour");
  const id = useId();
  const still = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const moc = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const flight = useRef<Animation | null>(null);
  const [steps] = useState(stepsHere);
  const [index, setIndex] = useState(0);
  /** The step Mộc has reached; its bubble shows only then. */
  const [arrived, setArrived] = useState(-1);
  const [leaving, setLeaving] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [ring, setRing] = useState<Box | null>(null);
  const step = steps[index]!;
  const last = index === steps.length - 1;
  const shown = arrived === index && !leaving;

  /** Measures the target, Mộc and the bubble, and returns where the pair goes. */
  const layOut = useCallback(() => {
    const m = moc.current;
    const b = bubble.current;
    if (!m || !b) return null;
    const view = { w: document.documentElement.clientWidth, h: window.innerHeight };
    const mocSize = { w: m.offsetWidth, h: m.offsetHeight };
    const bubbleSize = { w: b.offsetWidth, h: b.offsetHeight };
    const el = step.at ? findShown(step.at) : null;
    const target = el ? ringAround(el) : null;
    const corner = step.key === "home" ? home()?.getBoundingClientRect() : null;
    const p = corner
      ? {
          // Back in the corner: the bubble goes beside Mộc, or over him where it is narrow.
          moc: { x: corner.left, y: corner.top },
          bubble:
            corner.left - bubbleSize.w - 14 >= 16
              ? { x: corner.left - bubbleSize.w - 14, y: corner.bottom - bubbleSize.h - 8 }
              : { x: view.w - bubbleSize.w - 16, y: corner.top - bubbleSize.h },
          points: { up: true, left: false },
        }
      : placeTour(view, target, mocSize, bubbleSize, view.w < 768);
    setPlace(p);
    setRing(target);
    return p.moc;
  }, [step, home]);

  /** Flies from wherever Mộc is now, also in the middle of another flight. */
  const flyTo = useCallback(
    async (to: Place["moc"]) => {
      const m = moc.current;
      if (!m) return;
      const [x = "0", y = "0"] = getComputedStyle(m).translate.split(" ");
      flight.current?.cancel();
      m.style.translate = `${to.x}px ${to.y}px`;
      const { frames, duration } = flightPath({ x: parseFloat(x), y: parseFloat(y) }, to);
      if (still || !duration || !m.animate) return;
      flight.current = m.animate(frames, { duration, easing: "linear" });
      // Rejects when the next flight takes over.
      await flight.current.finished.catch(() => {});
    },
    [still],
  );

  // Starts in the corner, before the first paint of the effect below.
  useEffect(() => {
    const d = dialog.current;
    const corner = home()?.getBoundingClientRect();
    if (moc.current && corner) moc.current.style.translate = `${corner.left}px ${corner.top}px`;
    d?.showModal();
    return () => d?.close();
  }, [home]);

  useEffect(() => {
    if (leaving) return;
    let cancelled = false;
    void (async () => {
      const el = step.at ? findShown(step.at) : null;
      if (el && step.scroll) await scrollPage(el.getBoundingClientRect().top - TOP, still);
      if (cancelled) return;
      const to = layOut();
      if (to) await flyTo(to);
      if (!cancelled) setArrived(index);
    })();
    return () => {
      cancelled = true;
    };
  }, [index, step, leaving, still, layOut, flyTo]);

  useEffect(() => {
    if (!shown) return;
    next.current?.focus({ preventScroll: true });
    // The page can still move under the tour: a wheel, a resize, pictures that load.
    const follow = () => {
      const to = layOut();
      if (to && moc.current) moc.current.style.translate = `${to.x}px ${to.y}px`;
    };
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    const page = new ResizeObserver(follow);
    page.observe(document.body);
    return () => {
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
      page.disconnect();
    };
  }, [shown, layOut]);

  async function leave() {
    if (leaving) return;
    setLeaving(true);
    setRing(null);
    const corner = home()?.getBoundingClientRect();
    // Back to the top, where the visitor starts and the opening of a festive day plays.
    await Promise.all([
      corner ? flyTo({ x: corner.left, y: corner.top }) : null,
      scrollPage(-window.scrollY, still),
    ]);
    onEnd();
  }
  function forward() {
    if (!shown) return;
    if (last) void leave();
    else setIndex(index + 1);
  }
  const back = () => {
    if (shown && index > 0) setIndex(index - 1);
  };

  const pose: MocPose = !shown
    ? "fly"
    : !step.at
      ? "wave"
      : place?.points.up
        ? "pointUp"
        : "pointDown";
  const box = (b: Box): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h });

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      className={cx("tour", leaving && "is-leaving")}
      data-step={shown ? step.key : undefined}
      onCancel={(e) => {
        e.preventDefault();
        void leave();
      }}
      // The browser closes it by itself on a second Escape.
      onClose={(e) => {
        if (e.target === e.currentTarget && !leaving) onEnd();
      }}
      onClick={forward}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") forward();
        else if (e.key === "ArrowLeft") back();
      }}
    >
      <div
        className={cx("tour-ring", !ring && "is-none", !shown && "is-moving")}
        style={ring ? box(ring) : undefined}
        aria-hidden
      />
      <div
        ref={bubble}
        className={cx("tour-bubble", shown && "is-shown")}
        style={place ? { left: place.bubble.x, top: place.bubble.y } : undefined}
      >
        <div aria-live="polite">
          <h2
            id={`${id}-title`}
            className="font-display text-[23px] leading-tight font-extrabold tracking-tight"
          >
            {t(`${step.key}_title`)}
          </h2>
          <p id={`${id}-text`} className="mt-2 text-[15px] leading-relaxed">
            {t(`${step.key}_text`)}
          </p>
        </div>
        {/* The buttons act for themselves; anywhere else a click means Next. */}
        <div className="mt-4 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            ref={next}
            type="button"
            className="btn btn-son px-4 text-sm"
            aria-disabled={!shown}
            onClick={forward}
          >
            {index === 0 ? t("start") : last ? t("done") : t("next")}
          </button>
          {index > 0 ? (
            <button type="button" className="btn btn-vien px-4 text-sm" onClick={back}>
              {t("back")}
            </button>
          ) : null}
          {last ? null : (
            <button
              type="button"
              className="min-h-11 px-2 text-sm underline underline-offset-4"
              onClick={() => void leave()}
            >
              {t("skip")}
            </button>
          )}
          <span className="text-ink-muted ml-auto font-mono text-xs">
            <span aria-hidden>
              {index + 1}/{steps.length}
            </span>
            <span className="sr-only">
              {t("progress", { step: index + 1, total: steps.length })}
            </span>
          </span>
        </div>
      </div>
      <div ref={moc} className={cx("tour-moc", shown && "is-there")}>
        <div className={cx(shown && step.at && place?.points.left && "-scale-x-100")}>
          <Moc pose={pose} costume={costume} />
        </div>
      </div>
    </dialog>
  );
}
