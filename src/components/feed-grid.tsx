"use client";

import { Button, buttonClass } from "@montaku/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { promptNumber } from "@/lib/format";
import { aspectFor, mediaRatio } from "@/lib/masonry";
import type { Card, Page } from "@/server/api-types";
import { Masonry, type MasonryItem } from "./masonry";
import { PromptCard } from "./prompt-card";

type Status = "idle" | "loading" | "error";

interface Props {
  /** First page rendered on the server; null when that request failed. */
  initial: Page<Card> | null;
  /** Backend path without cursor, e.g. "/prompts?tab=new&kind=video". */
  endpoint: string;
  signedIn: boolean;
  /** Shown when the very first page is empty. */
  emptyText: string;
  /** Latest serial; the "Your prompt could be next" card prints latest + 1. Omit to hide it. */
  latestSerial?: number;
  /** Line under the last card. Defaults to the end-of-week sentence; null gives a short plain line. */
  endText?: string | null;
}

const withCursor = (endpoint: string, cursor: string) =>
  `${endpoint}${endpoint.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(cursor)}`;

/** Placeholder shapes shown in the shortest columns while the next page loads. */
const SKELETON_RATIOS = [1.25, 1, 1.5, 0.75, 1.25] as const;

/**
 * Masonry card list with infinite scroll by cursor (UC-PR-01, T-FD-02). An IntersectionObserver
 * near the bottom loads the next page; the "Load more" button stays as the keyboard and
 * no-observer fallback, and a failed page shows a retry. Remount (key) to reset on new filters.
 */
export function FeedGrid({ initial, endpoint, signedIn, emptyText, latestSerial, endText }: Props) {
  const t = useTranslations("feed");
  const tn = useTranslations("nav");
  const [items, setItems] = useState<Card[]>(initial?.items ?? []);
  const [cursor, setCursor] = useState<string | null>(initial ? initial.nextCursor : null);
  const [status, setStatus] = useState<Status>(initial ? "idle" : "error");
  const [started, setStarted] = useState(Boolean(initial));
  const [live, setLive] = useState("");
  const sentinel = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    if (status === "loading") return;
    if (started && !cursor) return;
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setStatus("loading");
    try {
      const page = await api<Page<Card>>(
        started && cursor ? withCursor(endpoint, cursor) : endpoint,
        { signal: ctrl.signal },
      );
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setCursor(page.nextCursor);
      setStarted(true);
      setStatus("idle");
      setLive(t("loaded", { count: page.items.length }));
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setStatus("error");
    }
  }, [cursor, endpoint, started, status, t]);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || status !== "idle" || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void load();
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, status, load]);

  const done = started && !cursor;

  if (started && done && items.length === 0) {
    return (
      <p className="brush text-ink-muted py-16 text-center text-[30px]" role="status">
        {emptyText}
      </p>
    );
  }

  const cells: MasonryItem[] = items.map((p, i) => ({
    key: p.id,
    ratio: mediaRatio(p.media),
    node: <PromptCard prompt={p} signedIn={signedIn} priority={i < 4} />,
  }));
  if (status === "loading")
    SKELETON_RATIOS.forEach((ratio, n) =>
      cells.push({
        key: `skeleton-${n}`,
        ratio,
        body: 52,
        node: (
          <div className="card-skeleton" aria-hidden>
            <div style={{ aspectRatio: aspectFor(ratio) }} />
            <p />
            <p />
          </div>
        ),
      }),
    );
  if (done && latestSerial != null)
    cells.push({
      key: "next",
      ratio: 0,
      body: 300,
      node: (
        <div className="border-ink-muted flex min-h-[280px] flex-col items-start justify-center gap-4 border-[1.5px] border-dashed p-6">
          <p className="text-ink-muted font-mono text-xs tracking-[0.14em]">
            {promptNumber(latestSerial + 1)}
          </p>
          <p className="brush text-[24px] leading-tight">{t("next")}</p>
          <p className="text-ink-muted text-sm">
            {t("nextSerial", { serial: promptNumber(latestSerial + 1) })}
          </p>
          <Link href="/post" className={buttonClass("son")}>
            {tn("post")}
          </Link>
        </div>
      ),
    });

  return (
    <>
      <div className="pt-8 pb-6">
        <Masonry items={cells} className="feed" busy={status === "loading"} />
      </div>

      <div ref={sentinel} className="flex flex-col items-center gap-4 pt-4 pb-16">
        {status === "error" ? (
          <>
            <p role="alert" className="text-ink max-w-[44ch] text-center">
              {t("error")}
            </p>
            <Button variant="vien" onClick={() => void load()}>
              {t("retry")}
            </Button>
          </>
        ) : done ? (
          endText === null ? (
            <p className="text-ink-muted pt-2 pb-4 text-center text-sm" data-testid="feed-end">
              {t("endAll")}
            </p>
          ) : (
            <p
              className="brush text-ink-muted pt-6 pb-8 text-center text-[30px]"
              data-testid="feed-end"
            >
              {endText ?? t("end")}
            </p>
          )
        ) : (
          <Button
            variant="vien"
            onClick={() => void load()}
            disabled={status === "loading"}
            aria-describedby="feed-live"
          >
            {status === "loading" ? t("loading") : t("more")}
          </Button>
        )}
        <p id="feed-live" role="status" className="sr-only">
          {live}
        </p>
      </div>
    </>
  );
}
