"use client";

import { startTransition, useCallback, useState, useTransition } from "react";

/**
 * One async action at a time, with its pending state from the click until the screen shows the
 * result: put `pending` / `busy(key)` on the Button that started it (spinner, no double click).
 *
 * Everything `fn` does runs inside one React transition. Call `inAction(() => router.refresh())`
 * after an await so the refresh joins it: the button stays busy until the fresh data is on screen,
 * not just until the request returned.
 */
export function useAction() {
  const [pending, start] = useTransition();
  const [key, setKey] = useState<string | null>(null);
  const run = useCallback((k: string, fn: () => Promise<unknown>) => {
    setKey(k);
    start(async () => {
      await fn();
    });
  }, []);
  return {
    pending,
    /** This action (by key) is the one running. */
    busy: (k: string) => pending && key === k,
    run,
  };
}

/** Wraps a router call (refresh/push) made after an await, so it joins the running action. */
export const inAction = (fn: () => void) => startTransition(fn);
