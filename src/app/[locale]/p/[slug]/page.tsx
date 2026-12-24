import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { localTitle, purposeLine } from "@/components/format";
import { TicketDetail } from "@/components/ticket-detail";
import { Link } from "@/i18n/navigation";
import { alternatesFor } from "@/lib/seo";
import { backend, getViewer } from "@/server/backend";
import { promptNumber } from "@/lib/format";

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await backend.ticket(slug).catch(() => null);
  if (!p) return {};
  const title = `${promptNumber(p.serial)} · ${localTitle(p, locale)}`;
  const image = p.media.kind === "video" ? p.media.poster : p.media.src;
  return {
    title,
    description: purposeLine(p, locale)?.text ?? p.promptText.slice(0, 160),
    alternates: alternatesFor(locale, `/p/${slug}`),
    robots: p.status === "published" ? undefined : { index: false },
    // Public metadata never carries Credit (NFR-UI-08). OG of a ticket: the result, Nº, kind, model.
    openGraph: {
      title,
      description: `${promptNumber(p.serial)} · ${p.kind.toUpperCase()} · ${p.model}`,
      type: "article",
      images: image ? [{ url: image, width: p.media.width, height: p.media.height }] : [],
    },
    twitter: { card: "summary_large_image", title },
  };
}

/** SSR detail page for SEO and direct links (T-DT-01). The feed opens the same view in a modal. */
export default async function PromptPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [p, viewer, t] = await Promise.all([
    backend.ticket(slug),
    getViewer(),
    getTranslations("detail"),
  ]);
  if (!p) notFound();

  return (
    <article className="wrap pt-10 pb-24" aria-labelledby="ticket-title">
      <Link
        href="/"
        className="mb-6 inline-flex gap-1.5 font-mono text-[13px] tracking-[0.06em] uppercase no-underline"
      >
        ← {t("back")}
      </Link>
      <TicketDetail p={p} viewer={viewer} titleId="ticket-title" />
    </article>
  );
}
