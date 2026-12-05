// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/en.json";

const push = vi.fn();
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));

const { LikeButton } = await import("./like-button");

const ui = (signedIn = true) => (
  <NextIntlClientProvider locale="en" messages={messages} timeZone="Asia/Ho_Chi_Minh">
    <LikeButton promptId="p1" initialCount={41} initialLiked={false} signedIn={signedIn} />
  </NextIntlClientProvider>
);

function deferredFetch() {
  let resolve!: (r: Response) => void;
  const fetchMock = vi.fn(() => new Promise<Response>((r) => (resolve = r)));
  vi.stubGlobal("fetch", fetchMock);
  return {
    fetchMock,
    respond: (status: number, body: unknown) => resolve(Response.json(body, { status })),
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  push.mockReset();
});

describe("LikeButton (T-SO-01)", () => {
  it("counts the like before the server answers, then keeps the server's number", async () => {
    const { fetchMock, respond } = deferredFetch();
    render(ui());
    await userEvent.click(screen.getByRole("button", { name: "Like, 41" }));
    expect(screen.getByRole("button", { name: "Remove like, 42" })).toHaveProperty(
      "ariaPressed",
      "true",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/prompts/p1/like",
      expect.objectContaining({ method: "POST" }),
    );
    await act(async () => respond(200, { liked: true, likeCount: 50 }));
    expect(await screen.findByRole("button", { name: "Remove like, 50" })).toBeTruthy();
  });

  it("rolls back when the like fails", async () => {
    const { respond } = deferredFetch();
    render(ui());
    await userEvent.click(screen.getByRole("button", { name: "Like, 41" }));
    await act(async () => respond(500, { error: { code: "INTERNAL", message: "boom" } }));
    expect(await screen.findByRole("button", { name: "Like, 41" })).toBeTruthy();
  });

  it("sends visitors to sign-in without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(ui(false));
    await userEvent.click(screen.getByRole("button", { name: "Like, 41" }));
    expect(push).toHaveBeenCalledWith("/sign-in");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
