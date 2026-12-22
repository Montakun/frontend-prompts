"use client";

import { useEffect, useRef, useState } from "react";
import type { Page } from "@/server/api-types";
import { api } from "./api";

type Row = { id: string };

/**
 * Lists already extended in this tab, by endpoint, so Back from a detail page shows the same rows
 * (and the browser can restore the scroll position). Written only from the click handler, so the
 * server never fills it.
 */
const extended = new Map<string, Page<Row>>();

/** The extended list, unless the first page changed since (new rows, new order). */
function restore<T extends Row>(endpoint: string, initial: Page<T>): Page<T> {
  const saved = extended.get(endpoint) as Page<T> | undefined;
  return saved && initial.items.every((s, i) => saved.items[i]?.id === s.id) ? saved : initial;
}

/**
 * "Show more" for a list whose first page came from the server: the next page is added under the
 * rows already shown, so the reader keeps their place. Remount (key) to reset on new filters.
 */
export function useMorePages<T extends Row>(endpoint: string, initial: Page<T>) {
  const [page, setPage] = useState(() => restore(endpoint, initial));
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  /** Rows the last page added, for the live region. */
  const [added, setAdded] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const load = async () => {
    if (status === "loading" || !page.nextCursor) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setStatus("loading");
    try {
      const cursor = encodeURIComponent(page.nextCursor);
      const next = await api<Page<T>>(
        `${endpoint}${endpoint.includes("?") ? "&" : "?"}cursor=${cursor}`,
        { signal: ctrl.signal },
      );
      const seen = new Set(page.items.map((s) => s.id));
      const fresh = next.items.filter((s) => !seen.has(s.id));
      const merged = { items: [...page.items, ...fresh], nextCursor: next.nextCursor };
      extended.set(endpoint, merged);
      setPage(merged);
      setStatus("idle");
      setAdded(fresh.length);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setStatus("error");
    }
  };

  return { page, status, added, load };
}
