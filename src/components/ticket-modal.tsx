"use client";

import { CloseIcon } from "@montakun/ui";
import { type ReactNode, useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * Modal shell for the intercepted /p/[slug] route. Native <dialog> + showModal():
 * focus is trapped, the feed behind is inert, Esc / backdrop / close button go back.
 *
 * The @modal slot has no catch-all page: on a soft navigation elsewhere Next keeps the slot's
 * last state, so the modal hides itself once the URL is no longer a ticket. (A `[...rest]`
 * catch-all returning null made the router's predicted tree disagree with the server's on
 * every navigation, which forced a second full RSC fetch and React's "called use() to
 * suspend… did not call use()" dev error, e.g. when opening the Leaderboard.)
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
  const pathname = usePathname();
  const onTicket = pathname.startsWith("/p/");
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    d.scrollTo({ top: 0 });
  }, [fullPageHref, onTicket]);

  const close = () => router.back();
  if (!onTicket) return null;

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
