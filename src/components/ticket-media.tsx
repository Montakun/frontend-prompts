"use client";

import { PlayIcon } from "@montakun/ui";
import { preload } from "react-dom";
import { isVideoFile } from "@/lib/card-preview";
import { formatDuration } from "@/lib/format";
import { originalOf, pictureAt } from "@/lib/picture";
import type { Media } from "@/server/api-types";
import { Picture } from "./picture";

const POSTER_WIDTH = 960;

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
  const isVideo = isVideoFile(media);
  const still = originalOf(media);
  const playing = isVideo && (playable || !still);
  // As wide as a phone screen in device pixels. <video> cannot choose between files.
  const poster = isVideo ? pictureAt(media, POSTER_WIDTH) : undefined;
  // The poster is the largest thing on the page, but the browser fetches posters last.
  if (playing && priority && poster) preload(poster, { as: "image", fetchPriority: "high" });
  return (
    <div className="ticket-media" style={{ aspectRatio: aspect }}>
      {playing ? (
        <video
          src={media.src}
          poster={poster}
          controls={playable}
          muted
          playsInline
          loop={!playable}
          preload="metadata"
          aria-label={alt}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <Picture
          media={media}
          alt={alt}
          sizes={sizes}
          priority={priority}
          className={playable ? "object-contain" : "object-cover"}
        />
      )}
      {media.kind === "video" && !playable ? (
        <span className="bg-ink text-paper absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-1 font-mono text-[11px] leading-none">
          <PlayIcon size={9} />
          {media.durationS ? formatDuration(media.durationS) : null}
        </span>
      ) : null}
    </div>
  );
}
