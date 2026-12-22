"use client";

import { useCallback, useEffect, useRef } from "react";

const SAVE_AFTER_MS = 500;

/**
 * Keeps what someone types in this browser, so a reload or a closed tab loses nothing.
 * `restore` gets the saved values once, after the first render. Drafts of another account on the
 * same browser are left alone. Pass a null key to turn it off; call the returned function once sent.
 */
export function useLocalDraft<T extends object>(
  key: string | null,
  owner: string,
  value: T,
  restore: (saved: Partial<T>) => void,
) {
  const restoreRef = useRef(restore);
  const last = useRef(JSON.stringify(value));
  const text = JSON.stringify(value);
  const sent = useRef(false);

  useEffect(() => {
    if (!key) return;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as {
        owner: string;
        value: Partial<T>;
      } | null;
      if (saved?.owner === owner) restoreRef.current(saved.value);
    } catch {
      // Storage blocked or a broken draft: start empty.
    }
  }, [key, owner]);

  useEffect(() => {
    if (!key || text === last.current) return;
    const timer = setTimeout(() => {
      last.current = text;
      if (sent.current) return;
      try {
        localStorage.setItem(key, `{"owner":${JSON.stringify(owner)},"value":${text}}`);
      } catch {
        // Storage full or blocked: the form still works.
      }
    }, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [key, owner, text]);

  return useCallback(() => {
    sent.current = true;
    if (key) localStorage.removeItem(key);
  }, [key]);
}
