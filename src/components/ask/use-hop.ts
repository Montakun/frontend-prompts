"use client";

import { useEffect, useState } from "react";
import type { MocPose } from "./moc";

/** One hop: pose and how long it is held (ms). */
const HOP: readonly (readonly [MocPose, number])[] = [
  ["crouch", 110],
  ["jump", 260],
  ["land", 120],
  ["idle", 130],
];
const HOPS = [...HOP, ...HOP];
const FIRST = 900;
const EVERY = 6_000;

/** Mộc hops twice every six seconds while `active`; still in a background tab. */
export function useHop(active: boolean): MocPose {
  const [pose, setPose] = useState<MocPose>("idle");
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout>;
    const step = (i: number) => {
      const next = HOPS[i];
      if (!next || (i === 0 && document.hidden)) {
        timer = setTimeout(() => step(0), EVERY);
        return;
      }
      setPose(next[0]);
      timer = setTimeout(() => step(i + 1), next[1]);
    };
    timer = setTimeout(() => step(0), FIRST);
    return () => {
      clearTimeout(timer);
      setPose("idle");
    };
  }, [active]);
  return pose;
}
