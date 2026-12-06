import { Seal } from "@montaku/ui";
import { getTranslations } from "next-intl/server";
import type { Card } from "@/server/api-types";
import { PromptCard } from "./prompt-card";

/** Brush headline (one per screen), a small stack of results and the "featured" seal. */
export async function Hero({ week, stack }: { week: number; stack: Card[] }) {
  const t = await getTranslations("hero");
  const [a, b] = stack;
  return (
    <section className="wrap grid items-center gap-8 pt-8 pb-4 md:grid-cols-[7fr_5fr] md:pt-[72px] md:pb-10">
      <div>
        <h1 className="brush text-[clamp(44px,6vw,86px)] tracking-[-0.02em]">
          {t.rich("title", { em: (c) => <em className="text-son not-italic">{c}</em> })}
        </h1>
        <p className="text-ink-muted mt-6 max-w-[36ch] text-base md:text-[19px]">{t("sub")}</p>
      </div>
      <div className="relative hidden h-[500px] md:block" aria-hidden>
        {a ? (
          <div className="absolute top-[60px] left-0 w-[260px] rotate-[-6deg]">
            <PromptCard prompt={a} bare ratio={3 / 4} sizes="260px" priority />
          </div>
        ) : null}
        {b ? (
          <div className="absolute top-0 left-[49%] w-[260px] rotate-[4deg]">
            <PromptCard prompt={b} bare ratio={1} sizes="260px" priority />
          </div>
        ) : null}
        <Seal
          className="absolute bottom-11 left-[36%] rotate-[-14deg]"
          top={t("featuredTop", { week })}
          main={t("featuredMain")}
        />
      </div>
    </section>
  );
}
