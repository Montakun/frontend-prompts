// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/en.json";
import type { TrialSummary } from "@/server/api-types";
import { LastTried } from "./last-tried";

const push = vi.fn();
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));

const ui = (initial: TrialSummary, signedIn = true) => (
  <NextIntlClientProvider locale="en" messages={messages} timeZone="Asia/Ho_Chi_Minh">
    <LastTried promptId="p1" promptModel="Kling 2.1" initial={initial} signedIn={signedIn} />
  </NextIntlClientProvider>
);
const at = "2026-12-24T05:00:00.000Z";
const none: TrialSummary = { works: 0, outdated: 0 };

/** Answers the models list with nothing and the report with `status` + `body`. */
function backend(status: number, body: unknown) {
  const mock = vi.fn(async (url: string, _init?: RequestInit) =>
    url.endsWith("/models") ? Response.json({ items: [] }) : Response.json(body, { status }),
  );
  vi.stubGlobal("fetch", mock);
  return () => mock.mock.calls.filter(([url]) => url.endsWith("/trial"));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  push.mockReset();
});

describe("LastTried", () => {
  it("says so when nobody tried it, without any date", () => {
    const { container } = render(ui(none));
    expect(screen.getByText("No try recorded yet.")).toBeTruthy();
    expect(container.querySelector("time")).toBeNull();
  });

  it("shows the date, the model that ran and who says so", () => {
    render(
      ui({ ...none, lastTried: { at, model: "@cf/google/gemma-4-26b-a4b-it", source: "site" } }),
    );
    expect(screen.getByText("Dec 24, 2026")).toBeTruthy();
    expect(screen.getByText("gemma-4-26b-a4b-it")).toBeTruthy();
    expect(screen.getByText("Run right here on Montakun.")).toBeTruthy();
  });

  it("asks which model was used, starting from the prompt's, then shows the new date", async () => {
    const calls = backend(200, {
      works: 0,
      outdated: 1,
      lastTried: { at, model: "Kling 3", source: "member", verdict: "outdated" },
      mine: { at, model: "Kling 3", verdict: "outdated" },
    });
    render(ui(none));
    await userEvent.click(screen.getByRole("button", { name: /^No longer works/ }));
    const model = screen.getByRole("combobox", { name: /Which model/ });
    expect(model).toHaveProperty("value", "Kling 2.1");
    await userEvent.clear(model);
    await userEvent.type(model, "Kling 3");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("A member says it no longer works.")).toBeTruthy();
    expect(screen.getByText(/You said it no longer works with Kling 3/)).toBeTruthy();
    expect(JSON.parse(calls()[0]![1]!.body as string)).toEqual({
      verdict: "outdated",
      model: "Kling 3",
    });
  });

  it("takes a report back", async () => {
    const calls = backend(200, none);
    render(ui({ ...none, works: 1, mine: { at, model: "Kling 2.1", verdict: "works" } }));
    await userEvent.click(screen.getByRole("button", { name: "Take it back" }));
    expect(await screen.findByText("No try recorded yet.")).toBeTruthy();
    expect(calls()[0]![1]!.method).toBe("DELETE");
  });

  it("explains a refused model name and keeps the form", async () => {
    backend(400, { error: { code: "BAD_REQUEST", message: "Write a model name" } });
    render(ui(none));
    await userEvent.click(screen.getByRole("button", { name: /^Still works/ }));
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Write a model name");
    expect(screen.getByRole("combobox")).toBeTruthy();
  });

  it("sends visitors to sign-in", async () => {
    render(ui(none, false));
    await userEvent.click(screen.getByRole("button", { name: /^Still works/ }));
    expect(push).toHaveBeenCalledWith("/sign-in");
  });
});
