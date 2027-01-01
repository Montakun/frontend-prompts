"use client";

import Image, { type ImageProps } from "next/image";
import { originalOf, pictureAt } from "@/lib/picture";
import type { Media } from "@/server/api-types";
import { optimizable } from "./format";

/**
 * A result, or the poster of a video, filling its box. The browser picks from the smaller copies
 * the backend made (`media.resized`); a file without copies is shown as it is, and files of this
 * site (/seed/…) go through next/image.
 */
export function Picture({
  media,
  ...props
}: { media: Media } & Omit<ImageProps, "src" | "fill" | "loader" | "unoptimized">) {
  const src = originalOf(media);
  if (!src) return null;
  const copies = Boolean(media.resized?.length);
  return (
    <Image
      {...props}
      src={src}
      fill
      loader={copies ? ({ width }) => pictureAt(media, width)! : undefined}
      unoptimized={!copies && !optimizable(src)}
    />
  );
}
