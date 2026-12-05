import { formatSerial } from "@montaku/core";
import type { PromptCard } from "@/server/api-types";

/** Ink strip of the latest serials, like a ticket printer's tape. Decorative. */
export function SerialBand({ items }: { items: PromptCard[] }) {
  const text = items
    .slice(0, 6)
    .map((p) => `${formatSerial(p.serial)} · ${p.model.toUpperCase()}`)
    .join("      ");
  return (
    <div
      aria-hidden
      className="bg-ink text-paper overflow-hidden py-3.5 font-mono text-[13px] leading-none tracking-[0.08em] whitespace-nowrap"
    >
      <span className="inline-block pr-12">{`${text}      `.repeat(3)}</span>
    </div>
  );
}
