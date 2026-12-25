"use client";

import { PlayIcon } from "@montakun/ui";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  galleryStills,
  isVideoFile,
  type PreviewMode,
  type PreviewState,
} from "@/lib/card-preview";
import { formatDuration } from "@/lib/format";
import { aspectFor } from "@/lib/masonry";
import type { Media } from "@/server/api-types";
import { optimizable } from "./format";

interface Props {
  media: Media;
  gallery?: Media[];
  alt: string;
  /** Height / width of the box (already clamped). */
  ratio: number;
  sizes: string;
  priority?: boolean;
  mode: PreviewMode;
  preview: PreviewState;
  /** Small coloured label in the corner ("Video", "Ảnh"…). */
  kindLabel?: string;
}

/**
 * Media of a feed card. The box reserves its aspect ratio before any file arrives (no layout
 * shift). At rest it shows the cover (a video's poster); while `preview.active` it slides through
 * the gallery or plays the muted clip. Extra files load only once the card has been hovered.
 */
export function CardMedia({
  media,
  gallery,
  alt,
  ratio,
  sizes,
  priority,
  mode,
  preview,
  kindLabel,
}: Props) {
  const video = mode === "video";
  const still = isVideoFile(media) ? media.poster : media.src;
  const slides = mode === "gallery" ? galleryStills(gallery) : [];

  return (
    <div className="card-media" style={{ aspectRatio: aspectFor(ratio) }}>
      {slides.length > 1 ? (
        <div
          className="card-strip"
          style={{ transform: `translateX(${-preview.slide * 100}%)` }}
          data-slide={preview.slide}
        >
          {slides.map((m, i) => (
            <div key={m.id || `${i}`} className="card-slide">
              {i === 0 || preview.primed ? (
                <Image
                  src={m.src}
                  alt={i === 0 ? alt : ""}
                  fill
                  sizes={sizes}
                  priority={i === 0 && priority}
                  loading={i === 0 ? (priority ? undefined : "lazy") : "eager"}
                  unoptimized={!optimizable(m.src)}
                  className="object-cover"
                />
              ) : null}
            </div>
          ))}
        </div>
      ) : still ? (
        <Image
          src={still}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={!optimizable(still)}
          className="object-cover"
        />
      ) : null}

      {video ? <CardVideo src={media.src} active={preview.active} /> : null}

      {kindLabel ? (
        <span className="card-kind" aria-hidden>
          {kindLabel}
        </span>
      ) : null}
      {media.kind === "video" ? (
        <span className="card-badge" aria-hidden>
          <PlayIcon size={9} />
          {media.durationS ? formatDuration(media.durationS) : null}
        </span>
      ) : null}
      {slides.length > 1 ? (
        <span className="card-dots" aria-hidden>
          {slides.map((m, i) => (
            <i key={m.id || `${i}`} data-on={i === preview.slide ? "" : undefined} />
          ))}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Muted inline loop over the poster. preload="none" until the first hover; then it plays, and
 * on leave it pauses and rewinds so the next hover starts from the beginning.
 */
function CardVideo({ src, active }: { src: string; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (active) {
      v.muted = true;
      v.preload = "auto";
      const p = v.play();
      if (p) p.catch(() => {});
    } else {
      v.pause();
      if (v.currentTime > 0) v.currentTime = 0;
    }
  }, [active]);

  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      tabIndex={-1}
      disablePictureInPicture
      className="card-video"
      data-playing={playing && active ? "" : undefined}
      onPlaying={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
    />
  );
}

/**
 * A text-only prompt says what it is for, in plain words, instead of showing its first lines.
 * The box is as tall as the line; `ratio` only where a list needs equal boxes (leaderboard).
 */
export function CardPurpose({
  id,
  text,
  lang,
  ratio,
  kindLabel,
}: {
  id?: string;
  text: string;
  lang: string;
  ratio?: number;
  kindLabel?: string;
}) {
  return (
    <div
      className="card-media card-purpose"
      style={ratio ? { aspectRatio: aspectFor(ratio) } : undefined}
    >
      <p id={id} lang={lang}>
        {text}
      </p>
      {kindLabel ? (
        <span className="card-kind" aria-hidden>
          {kindLabel}
        </span>
      ) : null}
    </div>
  );
}

/**
 * A text-only prompt (app / agent) has no result to show: the card shows the start of the
 * prompt instead, on the same paper, cut with a fade so the box keeps a steady height.
 */
export function CardText({
  text,
  lang,
  ratio,
  kindLabel,
}: {
  text: string;
  lang: string;
  ratio: number;
  kindLabel?: string;
}) {
  return (
    <div className="card-media card-text" style={{ aspectRatio: aspectFor(ratio) }}>
      <p lang={lang}>{text}</p>
      {kindLabel ? (
        <span className="card-kind" aria-hidden>
          {kindLabel}
        </span>
      ) : null}
    </div>
  );
}
