import { describe, expect, it } from "vitest";
import {
  canStart,
  galleryStills,
  GALLERY_MAX,
  initialPreview,
  isVideoFile,
  nextSlide,
  previewModeOf,
  previewReducer,
  type PreviewEnv,
  type PreviewEvent,
  type PreviewState,
} from "./card-preview";

const img = (n: number) => ({ kind: "image", src: `/seed/${n}.jpg` });
const video = { kind: "video", src: "/seed/terraces.mp4", poster: "/seed/terraces.jpg" };

const run = (env: PreviewEnv, events: PreviewEvent[], from: PreviewState = initialPreview) =>
  events.reduce((s, e) => previewReducer(s, e, env), from);

describe("card preview: mode", () => {
  it("plays real video files, not stills labelled video", () => {
    expect(isVideoFile(video)).toBe(true);
    expect(isVideoFile({ kind: "video", src: "/seed/pho.jpg" })).toBe(false);
    expect(previewModeOf({ media: video })).toBe("video");
    expect(previewModeOf({ media: { kind: "video", src: "/seed/pho.jpg" } })).toBe("none");
  });
  it("slides only when there are at least two still results", () => {
    expect(previewModeOf({ media: img(1), gallery: [img(1), img(2)] })).toBe("gallery");
    expect(previewModeOf({ media: img(1), gallery: [img(1)] })).toBe("none");
    expect(previewModeOf({ media: img(1) })).toBe("none");
    expect(previewModeOf({ media: img(1), gallery: [img(1), video] })).toBe("none");
  });
  it("caps the carousel", () => {
    const many = Array.from({ length: 9 }, (_, i) => img(i));
    expect(galleryStills(many)).toHaveLength(GALLERY_MAX);
    expect(galleryStills(undefined)).toEqual([]);
  });
});

describe("card preview: state machine", () => {
  const gallery: PreviewEnv = { mode: "gallery", reducedMotion: false };
  const vid: PreviewEnv = { mode: "video", reducedMotion: false };

  it("starts on mouse hover and on keyboard focus, never on touch", () => {
    expect(canStart({ type: "pointerenter", pointerType: "mouse" }, gallery)).toBe(true);
    expect(canStart({ type: "pointerenter", pointerType: "pen" }, gallery)).toBe(true);
    expect(canStart({ type: "pointerenter", pointerType: "touch" }, gallery)).toBe(false);
    expect(canStart({ type: "focus", focusVisible: true }, gallery)).toBe(true);
    // A tap focuses the link without :focus-visible: it must open the detail, not preview.
    expect(canStart({ type: "focus", focusVisible: false }, gallery)).toBe(false);
  });
  it("does nothing for single-result cards or with reduced motion", () => {
    const enter: PreviewEvent = { type: "pointerenter", pointerType: "mouse" };
    expect(run({ mode: "none", reducedMotion: false }, [enter])).toEqual(initialPreview);
    expect(run({ mode: "gallery", reducedMotion: true }, [enter])).toEqual(initialPreview);
    expect(run({ mode: "video", reducedMotion: true }, [enter])).toEqual(initialPreview);
  });
  it("advances one slide per tick, loops, and goes back to the cover on leave", () => {
    const s = run(gallery, [
      { type: "pointerenter", pointerType: "mouse" },
      { type: "tick", total: 3 },
      { type: "tick", total: 3 },
    ]);
    expect(s).toEqual({ active: true, slide: 2, primed: true });
    expect(previewReducer(s, { type: "tick", total: 3 }, gallery).slide).toBe(0);
    const left = previewReducer(s, { type: "pointerleave" }, gallery);
    expect(left).toEqual({ active: false, slide: 0, primed: true });
  });
  it("keeps files primed after leaving so a second hover does not refetch", () => {
    const s = run(gallery, [
      { type: "pointerenter", pointerType: "mouse" },
      { type: "pointerleave" },
      { type: "pointerenter", pointerType: "mouse" },
    ]);
    expect(s).toEqual({ active: true, slide: 0, primed: true });
  });
  it("ignores ticks while idle and for videos", () => {
    expect(run(gallery, [{ type: "tick", total: 3 }])).toEqual(initialPreview);
    const playing = run(vid, [{ type: "pointerenter", pointerType: "mouse" }]);
    expect(previewReducer(playing, { type: "tick", total: 3 }, vid)).toBe(playing);
  });
  it("stops on blur; a repeated enter keeps the current slide", () => {
    const s = run(gallery, [
      { type: "focus", focusVisible: true },
      { type: "tick", total: 4 },
      { type: "pointerenter", pointerType: "mouse" },
    ]);
    expect(s.slide).toBe(1);
    expect(previewReducer(s, { type: "blur" }, gallery)).toEqual({
      active: false,
      slide: 0,
      primed: true,
    });
  });
  it("wraps slides", () => {
    expect([0, 1, 2].map((i) => nextSlide(i, 3))).toEqual([1, 2, 0]);
    expect(nextSlide(0, 1)).toBe(0);
    expect(nextSlide(0, 0)).toBe(0);
  });
});
