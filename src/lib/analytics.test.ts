// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const init = vi.fn();
const capture = vi.fn();
vi.mock("posthog-js/dist/module.slim.no-external", () => ({ posthog: { init, capture } }));

type BeforeSend = (e: { event: string; properties: object }) => { properties: object } | null;

/** The module reads the key when it loads, as Next writes it into the browser code. */
async function analytics(key = "phc_test") {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", key);
  return import("./analytics");
}
const settle = () => new Promise((r) => setTimeout(r, 30));
const browserSays = (signal: object) =>
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator) as object, signal));

beforeEach(() => {
  init.mockReset();
  capture.mockReset();
  vi.stubGlobal("requestIdleCallback", (run: () => void) => setTimeout(run));
  sessionStorage.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("track", () => {
  it("starts PostHog once, with the first event, and sends every event", async () => {
    const { track } = await analytics();
    expect(init).not.toHaveBeenCalled();
    track("like", { prompt_id: "p1" });
    track("save", { prompt_id: "p1" });
    await settle();
    expect(init).toHaveBeenCalledTimes(1);
    expect(capture.mock.calls).toEqual([
      ["like", { prompt_id: "p1" }],
      ["save", { prompt_id: "p1" }],
    ]);
  });

  it("does nothing without a key", async () => {
    const { track } = await analytics("");
    track("like", { prompt_id: "p1" });
    await settle();
    expect(init).not.toHaveBeenCalled();
  });

  it.each([{ doNotTrack: "1" }, { globalPrivacyControl: true }])(
    "does nothing when the browser says %o",
    async (signal) => {
      browserSays(signal);
      const { sendWaiting, track, trackOnNextPage } = await analytics();
      track("like", { prompt_id: "p1" });
      trackOnNextPage("publish_prompt", { kind: "image", published: true });
      sendWaiting();
      await settle();
      expect(init).not.toHaveBeenCalled();
      expect(sessionStorage).toHaveLength(0);
    },
  );

  it("drops what the SDK adds about the person, and events that are not ours", async () => {
    const { track } = await analytics();
    track("copy_prompt", { prompt_id: "p1", kind: "image", translated: false });
    await settle();
    const { before_send } = init.mock.calls[0]![1] as { before_send: BeforeSend };
    const out = before_send({
      event: "copy_prompt",
      properties: {
        token: "phc_test",
        distinct_id: "random",
        prompt_id: "p1",
        kind: "image",
        translated: false,
        $current_url: "https://montakun.com/en/u/minhthu?q=secret",
        $referrer: "https://mail.example/",
        $raw_user_agent: "Mozilla",
        $screen_width: 1280,
      },
    });
    expect(out!.properties).toEqual({
      token: "phc_test",
      distinct_id: "random",
      prompt_id: "p1",
      kind: "image",
      translated: false,
      $geoip_disable: true,
      $ip: null,
    });
    expect(before_send({ event: "$pageview", properties: {} })).toBeNull();
  });
});

describe("events of an action that leaves the page", () => {
  it("are sent once by the next page", async () => {
    const { sendWaiting, trackOnNextPage } = await analytics();
    trackOnNextPage("publish_prompt", { kind: "video", published: false });
    await settle();
    expect(capture).not.toHaveBeenCalled();
    sendWaiting();
    sendWaiting();
    await settle();
    expect(capture.mock.calls).toEqual([["publish_prompt", { kind: "video", published: false }]]);
  });

  it("counts a new account from the cookie of /auth/callback, once", async () => {
    document.cookie = "mtk-signup=google; path=/";
    const { sendWaiting } = await analytics();
    sendWaiting();
    sendWaiting();
    await settle();
    expect(capture.mock.calls).toEqual([["signup", { method: "google" }]]);
    expect(document.cookie).not.toContain("mtk-signup");
  });
});
