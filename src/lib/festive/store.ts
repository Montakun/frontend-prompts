"use client";

import { useSyncExternalStore } from "react";
import { festiveOn, vnDay, type FestiveId } from "./calendar";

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

/** Today's effect, whether or not the visitor turned it off; null on the server. */
export const useFestiveToday = (): FestiveId | null =>
  useSyncExternalStore(
    subscribe,
    () => festiveOn(new Date()),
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

let playing = false;
/** Set by the effect while its opening runs. */
export const setOpeningPlaying = (on: boolean) => {
  playing = on;
};
/** Today's opening is running or about to start, so the guided tour waits its turn. */
export const openingAhead = (id: FestiveId, waitedMs: number, now = new Date()): boolean =>
  playing || (waitedMs < 4_000 && read(OPENING_KEY) !== `${vnDay(now)} ${id}`);

/** True the first time it is asked on a day in Vietnam, and remembers it. */
export function takeOpening(id: FestiveId, now = new Date()): boolean {
  const key = `${vnDay(now)} ${id}`;
  if (read(OPENING_KEY) === key) return false;
  write(OPENING_KEY, key);
  return true;
}
