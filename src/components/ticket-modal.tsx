"use client";

import { CloseIcon } from "@montaku/ui";
import { type ReactNode, useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";

/**
 * Modal shell for the intercepted /p/[slug] route. Native <dialog> + showModal():
 * focus is trapped, the feed behind is inert, Esc / backdrop / close button go back.
 */
export function TicketModal({
  children,
  closeLabel,
  fullPageHref,
  fullPageLabel,
}: {
  children: ReactNode;
  closeLabel: string;
  fullPageHref: string;
  fullPageLabel: string;
}) {
  const router = useRouter();
  const locale = useLocale();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    d?.scrollTo({ top: 0 });
  }, [fullPageHref]);

  const close = () => router.back();

  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-ticket-title"
      className="phieu-dialog ticket-modal"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="bg-paper/95 border-rule sticky top-0 z-10 flex items-center justify-between border-b px-4 py-2.5 md:px-7">
        {/* Plain <a>: a hard navigation leaves the modal and renders the SSR page. */}
        <a
          href={`/${locale}${fullPageHref}`}
          className="font-mono text-[13px] tracking-[0.08em] underline-offset-4 hover:underline"
        >
          {fullPageLabel}
        </a>
        <button
          type="button"
          onClick={close}
          aria-label={closeLabel}
          className="btn btn-vien min-h-10 px-2.5"
          autoFocus
        >
          <CloseIcon />
        </button>
      </div>
      <div className="px-4 pt-6 pb-16 md:px-8 md:pt-8">{children}</div>
    </dialog>
  );
}
