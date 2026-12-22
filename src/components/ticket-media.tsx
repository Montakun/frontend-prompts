"use client";

import { PlayIcon } from "@montakun/ui";
import Image from "next/image";
import { formatDuration } from "@/lib/format";
import type { Media } from "@/server/api-types";
import { optimizable } from "./format";

/**
 * Result media inside a ticket. The frame reserves the exact ratio on paper-deep before the
 * file arrives (no spinner, no layout shift). Videos show their poster on the feed.
 */
export function TicketMedia({
  media,
  alt,
  aspect,
  sizes,
  priority,
  playable = false,
}: {
  media: Media;
  alt: string;
  aspect: string;
  sizes: string;
  priority?: boolean;
  /** Detail view: real <video> with controls. */
  playable?: boolean;
}) {
  // Seed data may give a video result as a still image only; never feed a JPEG to <video>.
  const srcIsImage = /\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(media.src);
  const isVideo = media.kind === "video" && !srcIsImage;
  const still = isVideo ? media.poster : media.src;
  return (
    <div className="ticket-media" style={{ aspectRatio: aspect }}>
      {isVideo && (playable || !still) ? (
        <video
          src={media.src}
          poster={media.poster}
          controls={playable}
          muted
          playsInline
          loop={!playable}
          preload="metadata"
          aria-label={alt}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : still ? (
        <Image
          src={still}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={!optimizable(still)}
          className={playable ? "object-contain" : "object-cover"}
        />
      ) : null}
      {media.kind === "video" && !playable ? (
        <span className="bg-ink text-paper absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-1 font-mono text-[11px] leading-none">
          <PlayIcon size={9} />
          {media.durationS ? formatDuration(media.durationS) : null}
        </span>
      ) : null}
    </div>
  );
}
