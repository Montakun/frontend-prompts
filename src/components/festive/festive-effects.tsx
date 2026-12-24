"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { festiveDay, takeOpening, useEffectsOff, useFestiveToday } from "@/lib/festive/store";
import { useTourAhead } from "@/lib/tour";
import { useReducedMotion } from "@/lib/use-media-query";

/** Pages people come to with something to type or decide. */
const FORM_PAGES = /^\/(post|sign-in|admin|feedback|me\/settings)(\/|$)/;

/** Run when the browser has nothing better to do; Safari has no requestIdleCallback. */
function whenIdle(fn: () => void) {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fn, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, 400);
  return () => window.clearTimeout(id);
}

/**
 * Festive effects on every page (Phúc, 2026-12-22): the paper takes the colour of the season,
 * and a canvas plays a short opening once a day, then a quiet part such as light snow. It lives in
 * the layout, so that part goes on from one page to the next. A click, a scroll or Escape ends the
 * opening. A first visit starts with the guided tour: the home page stays without motion until it is
 * over, and the opening plays right after it. With prefers-reduced-motion only the paper changes.
 * The canvas code loads after the page and only on a day that has an effect.
 */
export function FestiveEffects() {
  const t = useTranslations("festive");
  const pathname = usePathname();
  const path = useRef(pathname);
  const noOpening = useRef(false);
  const today = useFestiveToday();
  const off = useEffectsOff();
  const still = useReducedMotion();
  const id = off ? null : today;
  const tourAhead = useTourAhead();
  const hold = tourAhead && pathname === "/";
  const canvas = useRef<HTMLCanvasElement>(null);
  const skip = useRef<(() => void) | null>(null);
  const [opening, setOpening] = useState(false);
  const [covers, setCovers] = useState(false);

  useEffect(() => {
    path.current = pathname;
    noOpening.current = tourAhead;
  }, [pathname, tourAhead]);

  useEffect(() => {
    if (!id) return;
    const root = document.documentElement;
    root.dataset.festive = id;
    return () => {
      delete root.dataset.festive;
    };
  }, [id]);

  useEffect(() => {
    if (!id || still || hold) return;
    let stage: { skip: () => void; stop: () => void } | null = null;
    let cancelled = false;
    const cancelIdle = whenIdle(() => {
      void import("@/lib/festive/stage")
        .then(async ({ loadScene, startScene }) => {
          const scene = await loadScene(id);
          if (cancelled || !canvas.current) return;
          // Someone who is already reading further down, or came to fill in a form, gets the
          // quiet part only; so does a new visitor on another page, whose tour is still to come.
          const play =
            window.scrollY < 120 &&
            !FORM_PAGES.test(path.current) &&
            !noOpening.current &&
            takeOpening(id);
          stage = startScene(canvas.current, scene, {
            opening: play,
            day: festiveDay(id),
            onOpeningEnd: () => setOpening(false),
          });
          if (stage && play) {
            skip.current = stage.skip;
            setCovers(scene.covers ?? false);
            setOpening(true);
          }
        })
        // Decoration: a chunk that fails to load must not surface as an error.
        .catch(() => {});
    });
    return () => {
      cancelled = true;
      cancelIdle();
      stage?.stop();
      skip.current = null;
      setOpening(false);
    };
  }, [id, still, hold]);

  useEffect(() => {
    if (!opening) return;
    const end = () => {
      skip.current?.();
      setOpening(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    window.addEventListener("pointerdown", end);
    window.addEventListener("scroll", end, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", end);
      window.removeEventListener("scroll", end);
      window.removeEventListener("keydown", onKey);
    };
  }, [opening]);

  if (!id || still || hold) return null;
  return (
    <>
      <canvas
        ref={canvas}
        className="festive-canvas"
        // A click that ends an opening which hides the page must not press what is under it.
        data-covers={opening && covers ? "" : undefined}
        aria-hidden
        data-testid="festive-canvas"
      />
      {opening ? (
        <button
          type="button"
          className="festive-skip"
          onClick={() => {
            skip.current?.();
            setOpening(false);
          }}
        >
          {t("skip")}
        </button>
      ) : null}
    </>
  );
}
