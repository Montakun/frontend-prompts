import type { ButtonHTMLAttributes } from "react";
import { cx } from "../cx";

export type ButtonVariant = "son" | "muc" | "vien";

/** Class names for Son / Mực / Viền buttons; use on <a> or <Link> too. */
export const buttonClass = (variant: ButtonVariant = "son", className?: string) =>
  cx("btn", `btn-${variant}`, className);

/**
 * `pending`: the action started and has not finished. The button shows a spinner before its
 * label (CSS, `.btn[aria-busy]`), keeps its width and refuses further clicks.
 */
export function Button({
  variant = "son",
  className,
  type = "button",
  pending = false,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; pending?: boolean }) {
  return (
    <button
      type={type}
      className={buttonClass(variant, className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    />
  );
}
