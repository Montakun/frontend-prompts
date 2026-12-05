import { PROMPT_KINDS, type PromptKind } from "@montaku/core";
import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";

const STRIPE: Record<PromptKind | "all", string> = {
  all: "var(--color-ink)",
  image: "var(--color-kind-image)",
  video: "var(--color-kind-video)",
  app: "var(--color-kind-app)",
  agent: "var(--color-kind-agent)",
};

/** Kind chips; plain links so filtering works without JavaScript and is shareable. */
export async function KindFilters({ active, q }: { active?: PromptKind; q?: string }) {
  const t = await getTranslations("feed");
  const options = ["all", ...PROMPT_KINDS] as const;
  return (
    <nav
      aria-label={t("filters")}
      className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
    >
      {options.map((k) => {
        const current = (k === "all" && !active) || k === active;
        const query = { ...(k === "all" ? {} : { kind: k }), ...(q ? { q } : {}) };
        return (
          <Link
            key={k}
            href={{ pathname: "/", query }}
            className="chip"
            aria-current={current ? "true" : undefined}
            style={{ "--k": STRIPE[k] } as CSSProperties}
          >
            <i aria-hidden />
            {t(k)}
          </Link>
        );
      })}
    </nav>
  );
}
