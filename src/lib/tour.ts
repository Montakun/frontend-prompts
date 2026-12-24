"use client";

import { useSyncExternalStore } from "react";

/** The guided tour was finished or skipped in this browser. */
export const TOUR_KEY = "mtk-tour";

// Storage can throw (blocked cookies): no tour then, rather than one on every page load.
export function tourSeen(): boolean {
  try {
    return localStorage.getItem(TOUR_KEY) !== null;
  } catch {
    return true;
  }
}
export function rememberTour() {
  try {
    localStorage.setItem(TOUR_KEY, "1");
  } catch {
    /* nothing to remember with */
  }
}

/**
 * The first match that is laid out. A page that streams in is in the document, hidden, before it
 * is shown: being there is not enough.
 */
export const findShown = (selector: string): HTMLElement | null =>
  [...document.querySelectorAll<HTMLElement>(selector)].find(
    (el) => el.getClientRects().length > 0,
  ) ?? null;

let ahead: boolean | null = null;
const listeners = new Set<() => void>();
/** Set by the widget that runs the tour: due or running (true), over or not possible (false). */
export function setTourAhead(on: boolean) {
  ahead = on;
  listeners.forEach((fn) => fn());
}
/** The tour comes before the festive effects of the day (Phúc, 2026-12-22): they wait for it. */
export const useTourAhead = (): boolean =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => ahead ?? !tourSeen(),
    () => false,
  );

export interface Size {
  w: number;
  h: number;
}
export interface Box extends Size {
  x: number;
  y: number;
}
export interface Place {
  moc: { x: number; y: number };
  bubble: { x: number; y: number };
  /** Where the target is, seen from Mộc. */
  points: { up: boolean; left: boolean };
}

const EDGE = 16;
const GAP = 14;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

/**
 * Where Mộc and the speech bubble go for a step. Mộc is always the one next to the target.
 * Phones stack the two; wider screens put them side by side, beside a tall target and under (or
 * over) a flat one. When nothing fits, the pair stays on screen and may cover part of the target.
 */
export function placeTour(
  view: Size,
  target: Box | null,
  moc: Size,
  bubble: Size,
  stacked: boolean,
): Place {
  const pair: Size = stacked
    ? { w: Math.max(moc.w, bubble.w), h: moc.h + bubble.h }
    : { w: moc.w + GAP + bubble.w, h: Math.max(moc.h, bubble.h) };
  const right = view.w - EDGE;
  const bottom = view.h - EDGE;

  if (!target) {
    const x = (view.w - pair.w) / 2;
    const y = Math.max(EDGE, (view.h - pair.h) / 2);
    return {
      moc: stacked ? { x: (view.w - moc.w) / 2, y } : { x, y: y + (pair.h - moc.h) / 2 },
      bubble: stacked
        ? { x: (view.w - bubble.w) / 2, y: y + moc.h }
        : { x: x + moc.w + GAP, y: y + (pair.h - bubble.h) / 2 },
      points: { up: true, left: false },
    };
  }

  const cx = target.x + target.w / 2;
  const cy = target.y + target.h / 2;
  const under = target.y + target.h + GAP;
  const over = target.y - GAP - pair.h;
  const fitsUnder = under + pair.h <= bottom;

  let m: Place["moc"];
  let b: Place["bubble"];
  if (stacked) {
    const above = !fitsUnder && over >= EDGE;
    const y = above ? over : clamp(under, EDGE, Math.max(EDGE, bottom - pair.h));
    m = { x: clamp(cx - moc.w / 2, EDGE, right - moc.w), y: above ? y + bubble.h : y };
    b = { x: clamp(cx - bubble.w / 2, EDGE, right - bubble.w), y: above ? y : y + moc.h };
  } else {
    const onRight = target.x + target.w + GAP + pair.w <= right;
    const onLeft = target.x - GAP - pair.w >= EDGE;
    const beside = target.h > 160 && (onRight || onLeft);
    const y = beside
      ? clamp(cy - pair.h / 2, EDGE, Math.max(EDGE, bottom - pair.h))
      : !fitsUnder && over >= EDGE
        ? over
        : clamp(under, EDGE, Math.max(EDGE, bottom - pair.h));
    const mx = beside
      ? onRight
        ? target.x + target.w + GAP
        : target.x - GAP - moc.w
      : clamp(cx - moc.w / 2, EDGE, right - moc.w);
    // The bubble goes on the side away from the target, or wherever there is room for it.
    const roomRight = mx + pair.w <= right;
    const bx = (beside ? onRight : roomRight) ? mx + moc.w + GAP : mx - GAP - bubble.w;
    m = { x: mx, y: y + (pair.h - moc.h) / 2 };
    b = { x: Math.max(EDGE, bx), y: y + (pair.h - bubble.h) / 2 };
  }
  // Right above or below him, he points with the hand that is not at the bubble.
  const off = cx - (m.x + moc.w / 2);
  const left = Math.abs(off) < moc.w / 2 && !stacked ? b.x > m.x : off < 0;
  return { moc: m, bubble: b, points: { up: cy < m.y + moc.h / 2, left } };
}

/** Points of a flight: a curve that rises first, leaning into the direction of travel. */
export function flightPath(from: Place["moc"], to: Place["moc"]) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const lift = Math.min(120, distance * 0.25);
  const lean = clamp(dx / 24, -16, 16);
  const frames = Array.from({ length: 21 }, (_, i) => {
    const p = i / 20;
    const eased = p * p * (3 - 2 * p);
    const arc = Math.sin(Math.PI * p);
    return {
      translate: `${from.x + dx * eased}px ${from.y + dy * eased - lift * arc}px`,
      rotate: `${lean * arc}deg`,
    };
  });
  return { frames, duration: distance < 4 ? 0 : clamp(380 + distance * 0.5, 450, 950) };
}
