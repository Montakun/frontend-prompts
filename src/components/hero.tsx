import { Seal } from "@montakun/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { Card } from "@/server/api-types";
import { PromptCard } from "./prompt-card";

/**
 * Brush headline (one per screen), a small stack of results and the "featured" seal. The words
 * need no data, so they are in the first bytes of the page; the stack comes in when it is ready.
 */
export function Hero({ week, stack }: { week?: number; stack?: ReactNode }) {
  const t = useTranslations("hero");
  return (
    <section className="wrap grid items-center gap-8 pt-8 pb-4 md:pt-[72px] md:pb-10 lg:grid-cols-[7fr_5fr]">
      <div>
        <h1 className="brush hero-title text-[clamp(44px,6vw,86px)] tracking-[-0.02em]">
          {t.rich("title", { em: (c) => <em className="text-son not-italic">{c}</em> })}
        </h1>
        <p className="text-ink-muted mt-6 max-w-[36ch] text-base md:text-[19px]">{t("sub")}</p>
      </div>
      {/* The collage needs ~400 px beside the title: below lg the title takes the whole width. */}
      <div className="relative hidden h-[500px] lg:block" aria-hidden>
        {stack}
        {week ? (
          <Seal
            className="absolute bottom-11 left-[36%] rotate-[-14deg]"
            top={t("featuredTop", { week })}
            main={t("featuredMain")}
          />
        ) : null}
      </div>
    </section>
  );
}

export function HeroStack({ cards: [a, b] }: { cards: Card[] }) {
  return (
    <>
      {a ? (
        <div
          data-ledge="card"
          data-ledge-tilt={-6}
          className="absolute top-[60px] left-0 w-[260px] rotate-[-6deg]"
        >
          <PromptCard prompt={a} bare ratio={3 / 4} sizes="260px" priority />
        </div>
      ) : null}
      {b ? (
        <div
          data-ledge="card"
          data-ledge-tilt={4}
          className="absolute top-0 right-0 w-[260px] rotate-[4deg]"
        >
          <PromptCard prompt={b} bare ratio={1} sizes="260px" priority />
        </div>
      ) : null}
    </>
  );
}
