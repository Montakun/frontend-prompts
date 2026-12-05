import type { ButtonHTMLAttributes } from "react";
import { cx } from "../cx";

export type ButtonVariant = "son" | "muc" | "vien";

/** Class names for Son / Mực / Viền buttons; use on <a> or <Link> too. */
export const buttonClass = (variant: ButtonVariant = "son", className?: string) =>
  cx("btn", `btn-${variant}`, className);

export function Button({
  variant = "son",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
