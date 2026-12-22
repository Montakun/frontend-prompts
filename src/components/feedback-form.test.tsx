// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/en.json";

const push = vi.fn();
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));

const { FeedbackForm } = await import("./feedback-form");

function setup(from: string | undefined, answer: () => Response) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => answer());
  vi.stubGlobal("fetch", fetchMock);
  render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="Asia/Ho_Chi_Minh">
      <FeedbackForm from={from} />
    </NextIntlClientProvider>,
  );
  const sent = () => JSON.parse(String(fetchMock.mock.calls[0]![1].body)) as unknown;
  return { fetchMock, sent };
}
const write = (text: string) => userEvent.type(screen.getByRole("textbox"), text);
const submit = () => userEvent.click(screen.getByRole("button", { name: "Send" }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FeedbackForm", () => {
  it("sends the kind, the message and the page, then thanks", async () => {
    const { sent } = setup("/en/p/pho-1", () => Response.json({ id: "1" }, { status: 201 }));
    await userEvent.click(screen.getByRole("radio", { name: "An idea" }));
    await write("  A dark theme would be nice  ");
    await submit();
    expect(sent()).toEqual({
      kind: "idea",
      message: "A dark theme would be nice",
      page: "/en/p/pho-1",
    });
    expect(screen.getByRole("status").textContent).toContain("Thank you");
  });

  it("keeps the text and names the words when the message is insulting", async () => {
    setup(undefined, () =>
      Response.json(
        {
          error: {
            code: "BAD_REQUEST",
            message: "x",
            details: { reason: "abusive_language", words: ["you idiots"] },
          },
        },
        { status: 400 },
      ),
    );
    await write("fix this, you idiots");
    await submit();
    expect(screen.getByRole("alert").textContent).toContain("you idiots");
    expect(screen.getByRole("textbox")).toHaveProperty("value", "fix this, you idiots");
  });

  it("does not send a message that is too short, or a page from another site", async () => {
    const { fetchMock, sent } = setup("//evil.test/x", () => Response.json({}, { status: 201 }));
    await write("bad");
    await submit();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("at least 10");
    await write(" search results");
    await submit();
    expect(sent()).toEqual({ kind: "bug", message: "bad search results" });
  });
});
