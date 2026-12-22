import type { CSSProperties } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { promptNumber } from "@/lib/format";
import type { Card } from "@/server/api-types";
import { localTitle } from "./format";

/** Seconds per item: about 60 px/s for an average item, calm enough to read. */
const SECONDS_PER_ITEM = 5;

/**
 * Ink strip under the hero: trending prompts scrolling in a seamless loop. Each item links to
 * the prompt (the detail modal over the feed). The loop is two copies of the list moved by half
 * their width; the second copy is hidden from assistive tech and the keyboard. Hover or focus
 * pauses it; with prefers-reduced-motion it stands still and scrolls by hand.
 */
export async function PromptTicker({ items }: { items: Card[] }) {
  if (items.length === 0) return null;
  const [t, locale] = await Promise.all([getTranslations("feed"), getLocale()]);
  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} inert={copy || undefined}>
      {items.map((p) => (
        <li key={p.id}>
          <Link href={`/p/${p.slug}`} scroll={false} tabIndex={copy ? -1 : undefined}>
            <span className="ticker-num">{promptNumber(p.serial)}</span>
            <span className="ticker-title">{localTitle(p, locale)}</span>
            <span className="ticker-model">{p.model}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <section
      className="ticker"
      data-ledge="ticker"
      aria-label={t("ticker")}
      style={{ "--ticker-duration": `${items.length * SECONDS_PER_ITEM}s` } as CSSProperties}
      data-testid="ticker"
    >
      <div className="ticker-track">
        {list(false)}
        {list(true)}
      </div>
    </section>
  );
}

/** The strip without its prompts, one line high, so the feed below does not move. */
export const TickerPlaceholder = () => <div className="ticker h-[42px]" aria-hidden />;
