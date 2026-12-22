"use client";

import { CloseIcon, cx } from "@montakun/ui";
import { type ReactNode, useEffect, useRef } from "react";

/**
 * Native <dialog> opened with showModal(): the browser traps focus, makes the page inert
 * and closes on Esc. We only sync `open` and restore focus to the opener.
 */
export function Dialog({
  open,
  onClose,
  labelledBy,
  closeLabel,
  small = false,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  closeLabel: string;
  small?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement;
      d.showModal();
    } else if (!open && d.open) {
      d.close();
      (opener.current as HTMLElement | null)?.focus?.();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={cx("phieu-dialog", small && "is-small", className)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative p-5 md:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="btn btn-vien absolute top-3 right-3 min-h-10 px-2.5"
        >
          <CloseIcon />
        </button>
        {open ? children : null}
      </div>
    </dialog>
  );
}
