import { cx } from "@montakun/ui";
import { useTranslations } from "next-intl";
import type { Needs } from "@/server/api-types";

/** What it takes to use a prompt or skill, in two or three words: chat only, a tool, an API key. */
export function NeedsTag({ needs, className }: { needs: Needs; className?: string }) {
  const t = useTranslations("needs");
  return (
    <span className={cx("needs", className)} data-needs={needs} title={t(`${needs}Hint`)}>
      {t(needs)}
    </span>
  );
}

/** The same with what it means, for the page of one prompt or skill. */
export function NeedsLine({ needs, className }: { needs: Needs; className?: string }) {
  const t = useTranslations("needs");
  return (
    <p className={cx("flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm", className)}>
      <span className="needs" data-needs={needs}>
        {t(needs)}
      </span>
      <span className="text-ink-muted">{t(`${needs}Hint`)}</span>
    </p>
  );
}
