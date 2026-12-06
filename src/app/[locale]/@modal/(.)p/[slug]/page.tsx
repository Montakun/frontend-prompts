import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { TicketDetail } from "@/components/ticket-detail";
import { TicketModal } from "@/components/ticket-modal";
import { backend, getViewer } from "@/server/backend";
import { promptNumber } from "@/lib/format";

/** Detail as a modal over the feed (soft navigation from a ticket). Reload → the SSR page. */
export default async function TicketModalPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [p, viewer, t] = await Promise.all([
    backend.ticket(slug),
    getViewer(),
    getTranslations("detail"),
  ]);
  if (!p) notFound();
  return (
    <TicketModal
      closeLabel={t("close")}
      fullPageHref={`/p/${p.slug}`}
      fullPageLabel={promptNumber(p.serial)}
    >
      <TicketDetail p={p} viewer={viewer} titleId="modal-ticket-title" />
    </TicketModal>
  );
}
