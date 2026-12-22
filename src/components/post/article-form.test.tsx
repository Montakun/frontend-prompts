// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../../messages/en.json";

const router = { push: vi.fn(), refresh: vi.fn() };
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => router,
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const { ArticleForm } = await import("./article-form");
const BODY = "I tried an AI reviewer for three weeks. ".repeat(4).trim();

function setup(...answers: object[]) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json(answers.shift(), { status: 201 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="Asia/Ho_Chi_Minh">
      <ArticleForm viewerId="u1" />
    </NextIntlClientProvider>,
  );
  return fetchMock;
}
const field = (name: string) => screen.getByRole("textbox", { name });
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("ArticleForm", () => {
  it("asks for a title and enough text before sending", async () => {
    const fetchMock = setup();
    await click("Publish");
    expect(screen.getByText("Write a title of at least 5 characters.")).toBeTruthy();
    expect(screen.getByText("Write at least 100 characters.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows why a post is held, then edits the same post", async () => {
    const post = { id: "a1", slug: "three-weeks" };
    const fetchMock = setup(
      {
        ...post,
        status: "pending_review",
        check: { verdict: "invalid", reasons: ["It sells a course"], summary: "Mostly an ad." },
      },
      { ...post, status: "published", check: null },
    );
    await userEvent.type(field("Title"), "Three weeks with an AI reviewer");
    await userEvent.click(field("Your post"));
    await userEvent.paste(BODY);
    await click("Publish");
    expect(await screen.findByText("It sells a course")).toBeTruthy();
    expect(screen.getByText("Mostly an ad.")).toBeTruthy();

    await click("Edit the post");
    expect((field("Your post") as HTMLTextAreaElement).value).toBe(BODY);
    await click("Save and publish");
    expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
      ["/api/articles", "POST"],
      ["/api/articles/a1", "PATCH"],
    ]);
    expect(router.push).toHaveBeenCalledWith("/blog/three-weeks");
  });
});
