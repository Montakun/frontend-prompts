"use client";

import { cx } from "@montakun/ui";
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { estimateHeight, gridFor, layoutMasonry, phoneColumns } from "@/lib/masonry";

export interface MasonryItem {
  key: string;
  /** Height / width of the item's media, from the API (see `mediaRatio`). */
  ratio: number;
  /** Expected height under the media before measuring, in px. */
  body?: number;
  node: ReactNode;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Pinterest-style masonry. Items stay in feed order in the DOM (reading and Tab order follow the
 * feed); JavaScript places each one in the shortest column. It sets `top` and `left`, not `transform`:
 * going from CSS places to a transform counts as a layout shift although nothing moves. Before it has
 * measured (server HTML, no JS) the same columns are drawn by CSS: on a phone, floats put nearly
 * every card where it will stay; on wider screens a grid does so for the first row. Re-lays out on container resize and when a card's
 * height changes (fonts, text wrap); appending items never moves the ones already placed.
 */
export function Masonry({
  items,
  className,
  busy,
}: {
  items: MasonryItem[];
  className?: string;
  busy?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});

  // Container width.
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    setHeights((prev) => {
      let changed = false;
      const next: Record<string, number> = {};
      for (const child of Array.from(el.children) as HTMLElement[]) {
        const key = child.dataset.key;
        if (!key) continue;
        const h = child.offsetHeight;
        next[key] = h;
        if (prev[key] !== h) changed = true;
      }
      if (Object.keys(prev).length !== Object.keys(next).length) changed = true;
      return changed ? next : prev;
    });
  }, []);

  // Card heights: measured right after every render (before paint) and whenever one resizes.
  useIsoLayoutEffect(() => {
    if (width) measure();
  });
  useEffect(() => {
    const el = root.current;
    if (!el || !width || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    for (const child of Array.from(el.children)) ro.observe(child);
    return () => ro.disconnect();
  }, [items, width, measure]);

  const layout = useMemo(() => {
    if (!width) return null;
    const { columns, gap } = gridFor(width);
    const colW = (width - gap * (columns - 1)) / columns;
    const hs = items.map((it) => heights[it.key] ?? estimateHeight(it.ratio, colW, it.body));
    return layoutMasonry(hs, { width, columns, gap });
  }, [items, heights, width]);
  // Only the server HTML needs them; the first client render has to match it.
  const columns = layout ? undefined : phoneColumns(items);

  return (
    <div className="masonry-wrap">
      <div
        ref={root}
        className={cx("masonry", className)}
        data-ready={layout ? "" : undefined}
        style={layout ? { height: layout.height } : undefined}
        aria-busy={busy || undefined}
      >
        {items.map((it, i) => {
          const pos = layout?.positions[i];
          const style: CSSProperties | undefined =
            pos && layout ? { width: layout.columnWidth, left: pos.x, top: pos.y } : undefined;
          return (
            <div
              key={it.key}
              data-key={it.key}
              data-col={columns?.[i]}
              className="masonry-item"
              style={style}
            >
              {it.node}
            </div>
          );
        })}
      </div>
    </div>
  );
}
