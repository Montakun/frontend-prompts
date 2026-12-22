"use client";

import { useTranslations } from "next-intl";

const RATIOS = ["4 / 5", "1 / 1", "3 / 4", "4 / 3", "1 / 1", "4 / 5", "3 / 4", "1 / 1"] as const;

/** Card shapes with a line of text, while the first prompts of a feed load. */
export function FeedSkeleton() {
  const t = useTranslations("nav");
  return (
    <div role="status" aria-live="polite">
      <p className="text-ink-muted pt-6 text-sm">{t("loadingPage")}</p>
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

/** Lines of a list that is still loading. */
export function RowsSkeleton() {
  const t = useTranslations("nav");
  return (
    <div role="status" aria-live="polite" className="mt-6 max-w-[760px]">
      <p className="text-ink-muted text-sm">{t("loadingPage")}</p>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="card-skeleton mt-3 h-12" aria-hidden>
          <div className="h-full" />
        </div>
      ))}
    </div>
  );
}

/** Pages whose name is known before their content. */
type NamedPage =
  | "leaderboard"
  | "skills"
  | "search"
  | "post"
  | "feedback"
  | "notifications"
  | "signIn"
  | "privacy"
  | "terms";

/**
 * Shown the moment a link is clicked, while the server renders the next page (loading.tsx), and
 * first of all on a slow connection. It says where you are in words: grey frames alone look
 * broken (feedback of 2026-12-22). Client component so it needs no request data: Next prefetches
 * it with every visible link and swaps it in instantly.
 */
export function PageSkeleton({ page, feed = false }: { page?: NamedPage; feed?: boolean }) {
  const t = useTranslations();
  return (
    <div className="wrap py-10 md:py-16">
      {page ? (
        <p className="font-display text-[36px] font-extrabold tracking-tight md:text-[44px]">
          {t(`${page}.title`)}
        </p>
      ) : null}
      {feed ? <FeedSkeleton /> : <RowsSkeleton />}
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
