/**
 * Hover preview of a feed card, as a small state machine so it can be unit tested.
 *
 * - Several results: on hover (or keyboard focus) the media slides through them, one every
 *   SLIDE_MS, and goes back to the cover when the pointer or focus leaves.
 * - Video: on hover the muted clip plays inline and loops; on leave it pauses and rewinds.
 * - Touch never previews (no autoplay while scrolling; a tap opens the detail as before), and
 *   neither does prefers-reduced-motion.
 * - Extra images and the video file are fetched only after the first hover (`primed`).
 */

export const SLIDE_MS = 1800;
/** Cards show at most this many results in the hover carousel. */
export const GALLERY_MAX = 6;

const IMAGE_SRC = /\.(jpe?g|png|webp|avif|gif)(\?|$)/i;

export type PreviewMode = "none" | "gallery" | "video";

interface MediaLike {
  kind: string;
  src: string;
  poster?: string;
}

/** True when the media is a real video file (seed data may give a video ticket as a still). */
export const isVideoFile = (m: MediaLike) => m.kind === "video" && !IMAGE_SRC.test(m.src);

/** Still images of a gallery that the hover carousel shows (at most GALLERY_MAX). */
export const galleryStills = <T extends MediaLike>(gallery?: readonly T[]): T[] =>
  (gallery ?? []).filter((m) => m.src && !isVideoFile(m)).slice(0, GALLERY_MAX);

export function previewModeOf(card: { media: MediaLike; gallery?: MediaLike[] }): PreviewMode {
  if (isVideoFile(card.media)) return "video";
  return galleryStills(card.gallery).length > 1 ? "gallery" : "none";
}

export interface PreviewState {
  active: boolean;
  /** Current slide (gallery). Always 0 when inactive. */
  slide: number;
  /** Set on the first activation and kept, so leaving does not drop the loaded files. */
  primed: boolean;
}

export const initialPreview: PreviewState = { active: false, slide: 0, primed: false };

export type PreviewEvent =
  | { type: "pointerenter"; pointerType: string }
  | { type: "pointerleave" }
  | { type: "focus"; focusVisible: boolean }
  | { type: "blur" }
  | { type: "tick"; total: number };

export interface PreviewEnv {
  mode: PreviewMode;
  reducedMotion: boolean;
}

export const nextSlide = (slide: number, total: number) => (total > 1 ? (slide + 1) % total : 0);

/** Whether this input may start a preview. */
export function canStart(event: PreviewEvent, env: PreviewEnv): boolean {
  if (env.mode === "none" || env.reducedMotion) return false;
  if (event.type === "pointerenter")
    return event.pointerType === "mouse" || event.pointerType === "pen";
  if (event.type === "focus") return event.focusVisible;
  return false;
}

export function previewReducer(
  state: PreviewState,
  event: PreviewEvent,
  env: PreviewEnv,
): PreviewState {
  switch (event.type) {
    case "pointerenter":
    case "focus":
      if (state.active || !canStart(event, env)) return state;
      return { active: true, slide: 0, primed: true };
    case "pointerleave":
    case "blur":
      return state.active ? { ...state, active: false, slide: 0 } : state;
    case "tick":
      if (!state.active || env.mode !== "gallery") return state;
      return { ...state, slide: nextSlide(state.slide, event.total) };
  }
}
