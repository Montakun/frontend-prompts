"use client";

import { ChevronIcon, cx } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { Media } from "@/server/api-types";
import { TicketMedia } from "./ticket-media";

/**
 * As wide as the screen on a phone, but said to be 70%: at 2.6 or 3 pixels per point nobody sees the
 * difference, and the file is half as large, which decides when the page looks finished.
 */
const SIZES = "(max-width: 860px) 70vw, 58vw";

/**
 * Results of one ticket. One file: just the media. Several: a scroll-snap strip with
 * previous/next buttons, numbered dots and arrow-key support; swipe works natively.
 */
export function MediaCarousel({ media, title }: { media: Media[]; title: string }) {
  const t = useTranslations("detail");
  const [index, setIndex] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const total = media.length;

  const go = (n: number) => {
    const i = Math.max(0, Math.min(total - 1, n));
    const el = strip.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
    setIndex(i);
  };

  if (total <= 1) {
    const m = media[0];
    if (!m) return <div className="ticket-media aspect-[4/5]" />;
    return (
      <TicketMedia
        media={m}
        alt={m.kind === "video" ? t("videoLabel", { title }) : title}
        aspect={`${m.width || 4} / ${m.height || 5}`}
        sizes={SIZES}
        priority
        playable
      />
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("media")}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      <div
        ref={strip}
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto"
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          if (i !== index) setIndex(i);
        }}
      >
        {media.map((m, i) => (
          <div
            key={m.id}
            className="w-full shrink-0 snap-start"
            role="group"
            aria-roledescription="slide"
            aria-label={t("mediaCount", { n: i + 1, total })}
            aria-hidden={i !== index}
            inert={i !== index}
          >
            <TicketMedia
              media={m}
              alt={m.kind === "video" ? t("videoLabel", { title }) : title}
              aspect={`${m.width || 4} / ${m.height || 5}`}
              sizes={SIZES}
              priority={i === 0}
              playable
            />
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          className="btn btn-vien min-h-9 px-2.5"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label={t("mediaPrev")}
        >
          <ChevronIcon dir="left" />
        </button>
        <div className="flex items-center gap-1.5">
          {media.map((m, i) => (
            <button
              key={m.id}
              type="button"
              onClick={() => go(i)}
              aria-label={t("mediaGoTo", { n: i + 1, total })}
              aria-current={i === index ? "true" : undefined}
              className="grid h-7 w-6 place-items-center"
            >
              <span
                className={cx(
                  "border-ink block h-2.5 w-2.5 border",
                  i === index ? "bg-ink" : "bg-transparent",
                )}
              />
            </button>
          ))}
          <span className="text-ink-muted ml-2 font-mono text-xs" aria-live="polite">
            {t("mediaCount", { n: index + 1, total })}
          </span>
        </div>
        <button
          type="button"
          className="btn btn-vien min-h-9 px-2.5"
          onClick={() => go(index + 1)}
          disabled={index === total - 1}
          aria-label={t("mediaNext")}
        >
          <ChevronIcon dir="right" />
        </button>
      </div>
    </section>
  );
}
