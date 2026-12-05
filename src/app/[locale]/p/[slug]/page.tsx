import { formatSerial } from "@montaku/core";
import { CreditStamp } from "@montaku/ui";
import type { Metadata } from "next";
import Image from "next/image";
import { getFormatter, getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { localTitle } from "@/components/format";
import { InvoiceTable } from "@/components/invoice-table";
import { PromptPrint } from "@/components/prompt-print";
import { PromptTicket } from "@/components/prompt-ticket";
import { Link } from "@/i18n/navigation";
import { Ticket } from "@montaku/ui";
import { backend, getViewer } from "@/server/backend";

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await backend.ticket(slug);
  if (!p) return {};
  const title = `${formatSerial(p.serial)} · ${localTitle(p, locale)}`;
  return {
    title,
    description: p.promptText.slice(0, 160),
    alternates: {
      canonical: `/${locale}/p/${slug}`,
      languages: { en: `/en/p/${slug}`, vi: `/vi/p/${slug}`, "x-default": `/en/p/${slug}` },
    },
    // Public metadata never carries Credit (NFR-UI-08).
    openGraph: { title, images: p.media.src ? [{ url: p.media.src }] : [] },
  };
}

export default async function PromptPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [p, viewer] = await Promise.all([backend.ticket(slug), getViewer()]);
  if (!p) notFound();

  const [t, tk, format, currentLocale] = await Promise.all([
    getTranslations("detail"),
    getTranslations("kind"),
    getFormatter(),
    getLocale(),
  ]);
  const isOwner = viewer?.id === p.author.id;
  const earned = isOwner ? p.creditEarned : undefined;
  const title = localTitle(p, currentLocale);
  const serial = formatSerial(p.serial);

  return (
    <article className="wrap pt-10 pb-24">
      <Link
        href="/"
        className="mb-6 inline-flex gap-1.5 font-mono text-[13px] tracking-[0.06em] uppercase no-underline"
      >
        ← {t("back")}
      </Link>

      <div className="grid items-start gap-7 md:grid-cols-[7fr_5fr] md:gap-12">
        <Ticket kind={p.kind} kindLabel={tk(p.kind)} serial={serial} tilt={-0.6}>
          <div className="ticket-media">
            {p.media.src ? (
              <Image
                src={p.media.src}
                alt={title}
                width={p.media.width}
                height={p.media.height}
                sizes="(max-width: 860px) 100vw, 58vw"
                priority
                className="h-auto w-full"
              />
            ) : null}
          </div>
        </Ticket>

        <div>
          <p className="text-ink-muted font-mono text-xs tracking-[0.12em]">
            {serial} · {tk(p.kind)} · {t("postedBy")} {p.author.displayName.toUpperCase()}
          </p>
          <h1 className="font-display mt-2 mb-3 text-[32px] font-extrabold tracking-[-0.02em] md:text-[40px]">
            {title}
          </h1>
          <PromptPrint
            promptId={p.id}
            text={p.promptText}
            lang={p.lang}
            translation={p.translation}
            likeCount={p.likeCount}
            liked={p.likedByViewer}
            signedIn={Boolean(viewer)}
          />
          <InvoiceTable prompt={p} creditEarned={earned} />
          {isOwner ? (
            <div className="border-tem text-tem mt-6 flex items-center gap-4 border border-dashed p-3.5 text-sm">
              <CreditStamp amount={`+${format.number(earned ?? 0)}`} tilt={4} />
              <span>{t("ownerNote")}</span>
            </div>
          ) : null}
        </div>
      </div>

      {p.remixChain.length > 0 ? (
        <section className="mt-16">
          <h2 className="brush mb-5 text-[34px]">{t("remixChain")}</h2>
          <div className="relative grid grid-cols-2 gap-6 md:grid-cols-4">
            <div
              aria-hidden
              className="border-ink-muted absolute inset-x-0 top-1/2 -z-10 border-t-[1.5px] border-dashed"
            />
            {p.remixChain.map((c) => (
              <PromptTicket
                key={`${c.id}-chain`}
                prompt={c}
                ratio="4/3"
                signedIn={Boolean(viewer)}
                sizes="(max-width: 860px) 50vw, 25vw"
              />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
