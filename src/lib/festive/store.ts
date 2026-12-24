"use client";

import { useSyncExternalStore } from "react";
import { FESTIVE_IDS, festiveOn, nextDayOf, vnDay, type FestiveId } from "./calendar";

/** "Turn effects off", remembered in this browser. */
export const EFFECTS_OFF_KEY = "mtk-effects-off";
/** Day and effect of the last opening this browser saw: it plays once a day. */
export const OPENING_KEY = "mtk-effects-opening";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};

// Storage can throw (blocked cookies): the effects then run and forget the choice.
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* nothing to remember with */
  }
};

let offHere: boolean | null = null;
export function setEffectsOff(off: boolean) {
  offHere = off;
  write(EFFECTS_OFF_KEY, off ? "1" : null);
  listeners.forEach((fn) => fn());
}

/** On your own machine, ?festive=tet shows any effect, also one that is not approved. */
const previewed = (): FestiveId | null => {
  if (process.env.NODE_ENV === "production") return null;
  const asked = new URLSearchParams(window.location.search).get("festive");
  return FESTIVE_IDS.find((id) => id === asked) ?? null;
};

/** The day in Vietnam; in a preview, the first day the effect runs. */
export const festiveDay = (id: FestiveId, now = new Date()) =>
  (previewed() && nextDayOf(id, vnDay(now))) || vnDay(now);

/** Today's effect, whether or not the visitor turned it off; null on the server. */
export const useFestiveToday = (): FestiveId | null =>
  useSyncExternalStore(
    subscribe,
    () => previewed() ?? festiveOn(new Date()),
    () => null,
  );

export const useEffectsOff = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => {
      const stored = read(EFFECTS_OFF_KEY);
      return stored === null ? (offHere ?? false) : stored === "1";
    },
    () => false,
  );

/** True the first time it is asked on a day in Vietnam, and remembers it. */
export function takeOpening(id: FestiveId, now = new Date()): boolean {
  if (previewed()) return true;
  const key = `${vnDay(now)} ${id}`;
  if (read(OPENING_KEY) === key) return false;
  write(OPENING_KEY, key);
  return true;
}
