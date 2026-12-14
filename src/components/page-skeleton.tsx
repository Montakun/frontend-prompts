"use client";

import { useTranslations } from "next-intl";

const RATIOS = ["4 / 5", "1 / 1", "3 / 4", "4 / 3", "1 / 1", "4 / 5", "3 / 4", "1 / 1"] as const;

/**
 * Shown the moment a link is clicked, while the server renders the next page (loading.tsx).
 * Same paper and card-skeleton shapes as the feed, no spinner. Client component so it needs no
 * request data: Next prefetches it with every visible link and swaps it in instantly.
 */
export function PageSkeleton() {
  const t = useTranslations("nav");
  return (
    <div className="wrap" role="status" aria-live="polite">
      <span className="sr-only">{t("loadingPage")}</span>
      <div className="border-ink border-b pt-8 pb-6 md:pt-14" aria-hidden>
        <div className="card-skeleton h-9 w-[min(420px,70%)] md:h-11">
          <div className="h-full" />
        </div>
        <div className="mt-5 flex gap-2">
          {[88, 72, 96, 64].map((w) => (
            <div key={w} className="card-skeleton h-9" style={{ width: w }}>
              <div className="h-full" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 py-6 md:grid-cols-3 lg:grid-cols-4" aria-hidden>
        {RATIOS.map((ratio, i) => (
          <div key={i} className={`card-skeleton ${i >= 4 ? "hidden md:block" : ""}`}>
            <div style={{ aspectRatio: ratio }} />
            <p />
            <p />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Placeholder while a prompt opened from the feed loads into the modal. */
export function ModalSkeleton() {
  const t = useTranslations("nav");
  return (
    <div
      className="bg-ink/40 fixed inset-0 z-40 flex items-start justify-center md:pt-[4vh]"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">{t("loadingPage")}</span>
      <div
        className="bg-paper h-dvh w-full max-w-[1100px] overflow-hidden p-4 md:h-[92vh] md:p-8"
        aria-hidden
      >
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <div className="card-skeleton">
            <div style={{ aspectRatio: "4 / 3" }} />
          </div>
          <div className="flex flex-col gap-3">
            <div className="card-skeleton h-10 w-4/5">
              <div className="h-full" />
            </div>
            <div className="card-skeleton">
              <p />
              <p />
              <p />
            </div>
            <div className="card-skeleton h-40">
              <div className="h-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
