"use client";

import { formatSerial } from "@montaku/core";
import { Ticket } from "@montaku/ui";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ticketAspect } from "@/lib/feed-layout";
import type { Card } from "@/server/api-types";
import { localTitle, specLine } from "./format";
import { LikeButton } from "./like-button";
import { TicketMedia } from "./ticket-media";

interface Props {
  prompt: Card;
  tilt?: number;
  /** Media only (hero stack). */
  bare?: boolean;
  /** Force an aspect ratio, e.g. "4/3" in the remix chain. */
  ratio?: string;
  signedIn?: boolean;
  priority?: boolean;
  sizes?: string;
  /** Post preview: not a link, no like button. */
  preview?: boolean;
}

/** A feed ticket. The whole ticket opens the detail (modal over the feed on soft navigation). */
export function TicketCard({
  prompt: p,
  tilt = 0,
  bare,
  ratio,
  signedIn = false,
  priority,
  sizes = "(max-width: 860px) 100vw, 25vw",
  preview,
}: Props) {
  const t = useTranslations("ticket");
  const tk = useTranslations("kind");
  const tl = useTranslations("lang");
  const locale = useLocale();
  const serial = formatSerial(p.serial);
  const title = localTitle(p, locale);
  const wide = p.wide && !bare && !ratio;
  const aspect = ratio ?? ticketAspect(p.media, wide);

  return (
    <Ticket
      kind={p.kind}
      kindLabel={tk(p.kind)}
      serial={serial}
      tilt={tilt}
      bodyClassName={wide ? "md:grid md:grid-cols-[1.4fr_1fr] md:gap-4" : undefined}
    >
      <TicketMedia media={p.media} alt={title} aspect={aspect} sizes={sizes} priority={priority} />
      {bare ? null : (
        <div className="flex min-w-0 flex-col gap-2.5">
          <h3 className="text-lg leading-snug font-bold tracking-tight text-pretty">
            {preview ? (
              <span lang={p.titleTranslations?.[locale as "en" | "vi"] ? locale : p.lang}>
                {title}
              </span>
            ) : (
              <Link
                href={`/p/${p.slug}`}
                scroll={false}
                className="stretched"
                aria-label={t("open", { serial, title })}
              >
                {title}
              </Link>
            )}
          </h3>
          <p className="text-ink-muted font-mono text-[12.5px] leading-snug break-words">
            {specLine(p, (n) => t("seconds", { n }))}
            <span
              className="border-rule ml-1.5 border px-1 py-0.5 align-[1px] text-[10.5px] tracking-[0.08em]"
              title={t("writtenIn", { lang: tl(p.lang) })}
            >
              {p.lang.toUpperCase()}
            </span>
          </p>
          <div className="border-rule flex items-center justify-between gap-3 border-t border-dashed pt-2.5 text-sm font-semibold">
            <span className="min-w-0 truncate">{p.author.displayName}</span>
            {preview ? null : (
              <LikeButton
                promptId={p.id}
                initialCount={p.likeCount}
                initialLiked={p.likedByViewer}
                signedIn={signedIn}
              />
            )}
          </div>
        </div>
      )}
    </Ticket>
  );
}
