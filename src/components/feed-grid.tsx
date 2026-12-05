"use client";

import { formatSerial } from "@montaku/core";
import { Button, buttonClass, cx } from "@montaku/ui";
import { useTranslations } from "next-intl";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { staggerFor, tiltFor } from "@/lib/feed-layout";
import type { Card, Page } from "@/server/api-types";
import { TicketCard } from "./ticket-card";

type Status = "idle" | "loading" | "error";

interface Props {
  /** First page rendered on the server; null when that request failed. */
  initial: Page<Card> | null;
  /** Backend path without cursor, e.g. "/prompts?tab=new&kind=video". */
  endpoint: string;
  signedIn: boolean;
  /** Shown when the very first page is empty. */
  emptyText: string;
  /** Latest serial; the "Your next ticket" card prints latest + 1. Omit to hide the card. */
  latestSerial?: number;
  /** Line under the last ticket. Defaults to the end-of-week sentence; null hides it. */
  endText?: string | null;
}

const withCursor = (endpoint: string, cursor: string) =>
  `${endpoint}${endpoint.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(cursor)}`;

/**
 * The staggered 12-column ledger with infinite scroll by cursor (UC-PR-01, T-FD-02).
 * An IntersectionObserver loads the next page; the "Load more" button stays as the
 * keyboard and no-observer fallback. Off-screen slots skip rendering (content-visibility).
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

  return (
    <>
      <div className="feed pt-10 pb-6" aria-busy={status === "loading"}>
        {items.map((p, i) => (
          <div
            key={p.id}
            className={cx("slot", p.wide && "wide")}
            style={{ "--stagger": `${staggerFor(i)}px` } as CSSProperties}
          >
            <TicketCard
              prompt={p}
              tilt={tiltFor(p.id)}
              signedIn={signedIn}
              priority={i < 4}
              sizes={p.wide ? "(max-width: 860px) 100vw, 50vw" : undefined}
            />
          </div>
        ))}
        {status === "loading"
          ? [0, 1, 2, 3].map((n) => (
              <div
                key={`ph-${n}`}
                aria-hidden
                className="slot"
                style={{ "--stagger": `${staggerFor(items.length + n)}px` } as CSSProperties}
              >
                <div className="ticket-skeleton">
                  <i />
                  <div className="aspect-[4/5]" />
                </div>
              </div>
            ))
          : null}
        {done && latestSerial != null ? (
          <div
            className="slot slot-end"
            style={{ "--stagger": `${staggerFor(items.length)}px` } as CSSProperties}
          >
            <div className="border-ink-muted flex min-h-[300px] flex-col items-start justify-center gap-4 border-[1.5px] border-dashed p-7">
              <p className="text-ink-muted font-mono text-xs tracking-[0.14em]">
                {formatSerial(latestSerial + 1)}
              </p>
              <p className="brush text-[30px]">{t("next")}</p>
              <p className="text-ink-muted text-sm">
                {t("nextSerial", { serial: formatSerial(latestSerial + 1) })}
              </p>
              <Link href="/post" className={buttonClass("son")}>
                {tn("post")}
              </Link>
            </div>
          </div>
        ) : null}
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
          endText === null ? null : (
            <p className="brush text-ink-muted pt-6 pb-8 text-center text-[30px]">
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
