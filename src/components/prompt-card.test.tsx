// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { AnchorHTMLAttributes, ImgHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/en.json";
import type { Card, Media } from "@/server/api-types";

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  Link: ({
    href,
    scroll: _s,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { scroll?: boolean }) => (
    <a href={String(href)} {...rest} />
  ),
}));
vi.mock("next/image", () => ({
  default: ({
    fill: _f,
    priority: _p,
    unoptimized: _u,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...rest} />
  ),
}));

const { PromptCard } = await import("./prompt-card");
const { SLIDE_MS } = await import("@/lib/card-preview");

const m = (id: string, extra: Partial<Media> = {}): Media => ({
  id,
  kind: "image",
  src: `/seed/${id}.jpg`,
  width: 720,
  height: 900,
  ...extra,
});

const card = (over: Partial<Card> = {}): Card => ({
  id: "p1",
  serial: 481,
  slug: "lantern-481",
  kind: "image",
  title: "Hội An lantern seller",
  titleTranslations: { en: "Hội An lantern seller" },
  lang: "en",
  model: "flux 1.1 pro",
  spec: { aspect: "4:5" },
  author: { id: "u1", handle: "quanghuy", displayName: "Quang Huy" },
  likeCount: 3,
  likedByViewer: false,
  savedByViewer: false,
  commentCount: 0,
  wide: false,
  media: m("lantern"),
  publishedAt: "2026-12-01T00:00:00Z",
  ...over,
});

const ui = (c: Card, locale: "en" | "vi" = "en") => (
  <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Ho_Chi_Minh">
    <PromptCard prompt={c} />
  </NextIntlClientProvider>
);

const play = vi.fn(() => Promise.resolve());
const pause = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(HTMLMediaElement.prototype, "play", { configurable: true, value: play });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: pause });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  play.mockClear();
  pause.mockClear();
});

const article = () => screen.getByRole("article");
const slideOf = () => article().querySelector(".card-strip")?.getAttribute("data-slide");

describe("PromptCard hover preview", () => {
  const gallery = card({ gallery: [m("lantern"), m("lotus"), m("dalat")] });

  it("shows the cover only and loads the other results after the first hover", () => {
    render(ui(gallery));
    expect(article().querySelectorAll(".card-slide img")).toHaveLength(1);
    expect(article().querySelectorAll(".card-dots i")).toHaveLength(3);
    fireEvent.pointerEnter(article(), { pointerType: "mouse" });
    expect(article().querySelectorAll(".card-slide img")).toHaveLength(3);
  });

  it("slides every SLIDE_MS while hovered and returns to the cover on leave", () => {
    render(ui(gallery));
    fireEvent.pointerEnter(article(), { pointerType: "mouse" });
    expect(slideOf()).toBe("0");
    act(() => vi.advanceTimersByTime(SLIDE_MS));
    expect(slideOf()).toBe("1");
    act(() => vi.advanceTimersByTime(SLIDE_MS * 2));
    expect(slideOf()).toBe("0");
    act(() => vi.advanceTimersByTime(SLIDE_MS));
    expect(slideOf()).toBe("1");
    fireEvent.pointerLeave(article(), { pointerType: "mouse" });
    expect(slideOf()).toBe("0");
    act(() => vi.advanceTimersByTime(SLIDE_MS * 3));
    expect(slideOf()).toBe("0");
  });

  it("does not preview on touch", () => {
    render(ui(gallery));
    fireEvent.pointerEnter(article(), { pointerType: "touch" });
    act(() => vi.advanceTimersByTime(SLIDE_MS * 2));
    expect(slideOf()).toBe("0");
    expect(article().querySelectorAll(".card-slide img")).toHaveLength(1);
  });

  it("plays a video muted and inline on hover, pauses and rewinds on leave", () => {
    render(
      ui(
        card({
          kind: "video",
          media: m("terraces", {
            kind: "video",
            src: "/seed/terraces.mp4",
            poster: "/seed/terraces.jpg",
          }),
        }),
      ),
    );
    const video = article().querySelector("video")!;
    expect(video.getAttribute("preload")).toBe("none");
    expect(video.muted).toBe(true);
    expect(video.hasAttribute("playsinline")).toBe(true);
    expect(video.loop).toBe(true);
    expect(play).not.toHaveBeenCalled();
    fireEvent.pointerEnter(article(), { pointerType: "mouse" });
    expect(play).toHaveBeenCalledTimes(1);
    expect(video.preload).toBe("auto");
    Object.defineProperty(video, "currentTime", { configurable: true, writable: true, value: 2.5 });
    fireEvent.pointerLeave(article(), { pointerType: "mouse" });
    expect(pause).toHaveBeenCalled();
    expect(video.currentTime).toBe(0);
  });

  it("keeps a single-result card still and still links to the detail", () => {
    render(ui(card()));
    fireEvent.pointerEnter(article(), { pointerType: "mouse" });
    expect(article().getAttribute("data-active")).toBeNull();
    expect(article().querySelector(".card-dots")).toBeNull();
    expect(screen.getByRole("link", { name: /Open prompt #481/ }).getAttribute("href")).toBe(
      "/p/lantern-481",
    );
  });
});

describe("What a prompt is for", () => {
  const purpose = { en: "Turn a selfie into a poster", vi: "Biến ảnh selfie thành áp phích" };
  const media = m("", { src: "" });
  const text = "---\nname: poster\ndescription: Makes posters.\n---\n# Steps";

  it("replaces the first lines of a text-only prompt, in the reader's language", () => {
    const { rerender } = render(
      ui(card({ kind: "agent", media, excerpt: text, purpose, lang: "en" })),
    );
    expect(screen.getByText(purpose.en).getAttribute("lang")).toBe("en");
    expect(screen.queryByText(/name: poster/)).toBeNull();
    rerender(ui(card({ kind: "agent", media, excerpt: text, purpose, lang: "en" }), "vi"));
    expect(screen.getByText(purpose.vi).getAttribute("lang")).toBe("vi");
  });

  it("falls back to the other language, then to the prompt itself", () => {
    const { rerender } = render(
      ui(card({ kind: "agent", media, excerpt: text, purpose: { en: purpose.en } }), "vi"),
    );
    expect(screen.getByText(purpose.en).getAttribute("lang")).toBe("en");
    rerender(ui(card({ kind: "agent", media, excerpt: text })));
    expect(screen.getByText(/name: poster/)).toBeTruthy();
  });

  it("describes the link of a card with a result, and Esc hides it until the pointer leaves", () => {
    render(ui(card({ purpose })));
    const link = screen.getByRole("link", { name: /Open prompt/ });
    expect(document.getElementById(link.getAttribute("aria-describedby")!)?.textContent).toBe(
      purpose.en,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(article().hasAttribute("data-purpose-off")).toBe(false);
    fireEvent.pointerEnter(article(), { pointerType: "mouse" });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(article().hasAttribute("data-purpose-off")).toBe(true);
    fireEvent.pointerLeave(article(), { pointerType: "mouse" });
    expect(article().hasAttribute("data-purpose-off")).toBe(false);
  });

  it("adds nothing when the line is not known", () => {
    render(ui(card()));
    expect(article().querySelector(".card-use")).toBeNull();
    expect(screen.getByRole("link", { name: /Open prompt/ }).hasAttribute("aria-describedby")).toBe(
      false,
    );
  });
});
