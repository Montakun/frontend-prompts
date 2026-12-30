import type { Media } from "@/server/api-types";
import { isVideoFile } from "./card-preview";

/** The widest copy the backend makes. A picture that has it never needs the original on screen. */
const LARGEST_COPY = 1600;

/** The picture that stands for a result: itself, or the poster of a video. */
export const originalOf = (m: Media) => (isVideoFile(m) ? m.poster : m.src);

/** The smallest file that still fills `width` device pixels. */
export function pictureAt(m: Media, width: number): string | undefined {
  const copies = m.resized ?? [];
  const last = copies.at(-1);
  return (
    copies.find((c) => c.width >= width)?.src ??
    (last && last.width >= LARGEST_COPY ? last.src : originalOf(m))
  );
}
