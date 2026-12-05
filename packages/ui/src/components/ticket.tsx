import type { CSSProperties, ReactNode } from "react";
import { cx } from "../cx";

export type TicketKind = "image" | "video" | "app" | "agent";

export interface TicketProps {
  kind: TicketKind;
  /** Printed label on the stub, e.g. "IMAGE" / "ẢNH". */
  kindLabel: string;
  /** "Nº 000482", never locale-formatted. */
  serial: string;
  /** Tilt in degrees, -1.5..1.5 on the feed (ignored with reduced motion). */
  tilt?: number;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** A numbered ticket: coloured stub, perforation, two punched holes, serrated edge. */
export function Ticket({
  kind,
  kindLabel,
  serial,
  tilt = 0,
  className,
  bodyClassName,
  children,
}: TicketProps) {
  return (
    <article
      className={cx("ticket", className)}
      data-kind={kind}
      style={{ "--tilt": `${tilt}deg` } as CSSProperties}
    >
      <div className="ticket-stub" aria-hidden>
        <span>{kindLabel}</span>
        <span>{serial}</span>
      </div>
      <div className={cx("flex min-w-0 flex-col gap-2.5 p-3 pb-3.5", bodyClassName)}>
        {children}
      </div>
    </article>
  );
}
