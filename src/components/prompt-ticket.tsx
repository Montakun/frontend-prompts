import { Ticket } from "@montaku/ui";
import { formatSerial } from "@montaku/core";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { PromptCard } from "@/server/api-types";
import { localTitle, specLine } from "./format";
import { LikeButton } from "./like-button";

interface Props {
  prompt: PromptCard;
  tilt?: number;
  /** Media only: hero stack, detail page, remix chain. */
  bare?: boolean;
  /** Force an aspect ratio (e.g. "4/3" in the remix chain). */
  ratio?: string;
  signedIn?: boolean;
  priority?: boolean;
  sizes?: string;
}

export async function PromptTicket({
  prompt: p,
  tilt = 0,
  bare,
  ratio,
  signedIn = false,
  priority,
  sizes = "(max-width: 860px) 100vw, 25vw",
}: Props) {
  const [t, tk, tl, locale] = await Promise.all([
    getTranslations("ticket"),
    getTranslations("kind"),
    getTranslations("lang"),
    getLocale(),
  ]);
  const serial = formatSerial(p.serial);
  const title = localTitle(p, locale);
  const wide = p.wide && !bare && !ratio;
  const aspect = ratio ?? (wide ? "16/9" : `${p.media.width}/${p.media.height}`);

  const media = (
    <div className="ticket-media" style={{ aspectRatio: aspect }}>
      {p.media.src ? (
        <Image
          src={p.media.src}
          alt={title}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : null}
      {p.media.duration ? (
        <span className="bg-ink text-paper absolute bottom-2 left-2 px-1.5 py-1 font-mono text-[11px] leading-none">
          {p.media.duration}
        </span>
      ) : null}
    </div>
  );

  return (
    <Ticket
      kind={p.kind}
      kindLabel={tk(p.kind)}
      serial={serial}
      tilt={tilt}
      bodyClassName={wide ? "md:grid md:grid-cols-[1.4fr_1fr] md:gap-4" : undefined}
    >
      {media}
      {bare ? null : (
        <div className="flex flex-col gap-2.5">
          <h3 className="text-lg leading-snug font-bold tracking-tight text-pretty">
            <Link
              href={`/p/${p.slug}`}
              className="stretched"
              aria-label={t("open", { serial, title })}
            >
              {title}
            </Link>
          </h3>
          <p className="text-ink-muted font-mono text-[12.5px] leading-snug">
            {specLine(p, (n) => t("seconds", { n }))}
            <span
              className="border-rule ml-1.5 border px-1 py-0.5 align-[1px] text-[10.5px] tracking-[0.08em]"
              title={t("writtenIn", { lang: tl(p.lang) })}
              lang={p.lang}
            >
              {p.lang.toUpperCase()}
            </span>
          </p>
          <div className="border-rule flex items-center justify-between border-t border-dashed pt-2.5 text-sm font-semibold">
            <span>{p.author.displayName}</span>
            <LikeButton
              promptId={p.id}
              initialCount={p.likeCount}
              initialLiked={p.likedByViewer}
              signedIn={signedIn}
            />
          </div>
        </div>
      )}
    </Ticket>
  );
}
