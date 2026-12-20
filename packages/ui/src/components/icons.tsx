import type { SVGProps } from "react";

/** Thin-stroke SVG icons (DESIGN.md §7: no emoji or glyph icons). */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size: number): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  "aria-hidden": true,
  focusable: false,
});

export function HeartIcon({ size = 16, filled, ...p }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} strokeLinejoin="round" {...p}>
      <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.9 3.6 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.4 0 5.5 3.4 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z" />
    </svg>
  );
}

export function CopyIcon({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <rect x="8" y="8" width="12" height="12" />
      <path d="M16 8V4H4v12h4" />
    </svg>
  );
}

export function SearchIcon({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function PlusIcon({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function BellIcon({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={1.75} strokeLinejoin="round" {...p}>
      <path d="M6 16V10a6 6 0 1 1 12 0v6l1.5 2h-15z" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

export function BookmarkIcon({ size = 16, filled, ...p }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} strokeLinejoin="round" {...p}>
      <path d="M6 3.5h12v17l-6-4.2-6 4.2z" />
    </svg>
  );
}

export function FlagIcon({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} strokeLinejoin="round" {...p}>
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}

export function ChevronIcon({
  size = 18,
  dir = "right",
  ...p
}: IconProps & { dir?: "left" | "right" | "down" }) {
  const d = { right: "m9 5 7 7-7 7", left: "m15 5-7 7 7 7", down: "m5 9 7 7 7-7" }[dir];
  return (
    <svg {...base(size)} {...p}>
      <path d={d} />
    </svg>
  );
}

export function CloseIcon({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  );
}

/** Menu: three ruled lines, the last one short like the end of a ledger entry. */
export function MenuIcon({ size = 20, ...p }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={1.75} {...p}>
      <path d="M4 7h16M4 12h16M4 17h9" />
    </svg>
  );
}

export function UploadIcon({ size = 22, ...p }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={1.75} {...p}>
      <path d="M12 16V4M7 9l5-5 5 5M4 15v5h16v-5" />
    </svg>
  );
}

export function TrashIcon({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={1.75} {...p}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  );
}

export function PlayIcon({ size = 14, ...p }: IconProps) {
  return (
    <svg {...base(size)} fill="currentColor" stroke="none" {...p}>
      <path d="M7 4.5v15l12-7.5z" />
    </svg>
  );
}

export function CheckIcon({ size = 16, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

export function LinkIcon({ size = 14, ...p }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={1.75} {...p}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  );
}

/**
 * Credit: a four-point star with the red cursor block from the seal's "M_" (DESIGN.md §7).
 * The star takes currentColor (tem blue in the header); the cursor block stays son red.
 * `mono` drops the red block for one-colour places (e.g. on a tem-blue fill).
 */
export function CreditIcon({ size = 18, mono, ...p }: IconProps & { mono?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false} {...p}>
      <path
        fill="currentColor"
        d="M9.84 .82c.64 4.97 3.86 8.19 8.83 9.02-4.97.83-8.19 4.05-8.83 9.02-.64-4.97-3.86-8.19-8.83-9.02C5.98 9.01 9.2 5.79 9.84.82z"
      />
      {mono ? null : <rect x="16.6" y="19" width="6" height="3" fill="var(--color-son)" />}
    </svg>
  );
}

/** Speech bubble with a question: the assistant ("Ask"). */
export function AskIcon({ size = 18, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M10 9.2a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4" />
      <path d="M12 14.2v.01" />
    </svg>
  );
}
