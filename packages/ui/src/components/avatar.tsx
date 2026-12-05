import { cx } from "../cx";

const initialsOf = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    (parts[0]?.[0] ?? "?") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")
  ).toUpperCase();
};

/**
 * Square avatar (DESIGN.md: square corners). Without a photo it prints the initials
 * in mono on paper-deep, like a name stamped on a ledger card.
 */
export function Avatar({
  name,
  src,
  size = 40,
  className,
  alt = "",
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
  alt?: string;
}) {
  const style = { width: size, height: size };
  if (src)
    // Plain <img>: avatars come from any storage host and are tiny.
    return (
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        style={style}
        className={cx("avatar", className)}
      />
    );
  return (
    <span
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      style={{ ...style, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      className={cx("avatar avatar-initials", className)}
    >
      {initialsOf(name)}
    </span>
  );
}
