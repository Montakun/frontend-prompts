import type { SVGProps } from "react";

/** The red seal "M" with a cursor block, printed slightly off at -5° (DESIGN.md §4). */
export function SealMark({ size = 38, ...p }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden
      focusable={false}
      style={{ rotate: "-5deg", color: "var(--color-son)" }}
      {...p}
    >
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
      />
      <rect
        x="10"
        y="10"
        width="44"
        height="44"
        rx="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M19 45V20l13 14 13-14v25"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <rect x="28" y="42" width="8" height="4" fill="currentColor" />
    </svg>
  );
}

/** Lockup "montakun / PROMPTS · Nº 000482". */
const SERIAL_LINE =
  "text-ink-muted mt-[3px] block font-mono text-[10px] leading-none tracking-[0.12em]";

export function Lockup({
  product,
  serial,
  compact = false,
}: {
  product: string;
  serial?: string;
  /** Hide the product/serial line on phones, and the wordmark too below 360px, where the header has no room for them. */
  compact?: boolean;
}) {
  return (
    <span className="flex items-center gap-2.5">
      <SealMark />
      <span className={compact ? "max-[359px]:sr-only" : undefined}>
        <b className="font-display block text-[22px] leading-none font-extrabold tracking-tight">
          montakun
        </b>
        <small
          // Two whole class strings: prettier-plugin-tailwindcss trims the space before a
          // class joined into a template literal, which once glued max-sm:hidden onto the
          // tracking class so neither applied.
          className={compact ? `${SERIAL_LINE} max-sm:hidden` : SERIAL_LINE}
        >
          {product}
          {serial ? ` · ${serial}` : ""}
        </small>
      </span>
    </span>
  );
}
