// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Skill } from "@/server/api-types";
import messages from "../../messages/vi.json";

vi.mock("@/i18n/navigation", () => ({ Link: (p: ComponentProps<"a">) => <a {...p} /> }));

const { SkillResults } = await import("./skill-results");

const skill = (id: string) =>
  ({
    id,
    slug: id,
    name: id,
    type: "skill_md",
    promptCount: 1,
    createdBy: { handle: "an", displayName: "An" },
  }) as Skill;

const ui = (endpoint: string, first = ["a", "b"]) => (
  <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
    <SkillResults initial={{ items: first.map(skill), nextCursor: "c 1" }} endpoint={endpoint} />
  </NextIntlClientProvider>
);

const names = () =>
  screen
    .getAllByRole("link")
    .map((a) => a.getAttribute("href"))
    .filter((h) => h?.startsWith("/skills/"))
    .map((h) => h?.slice("/skills/".length));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SkillResults", () => {
  it("adds the next page under the rows already shown, and keeps it after Back", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ items: [skill("b"), skill("c")], nextCursor: null }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { unmount } = render(ui("/skills?sort=stars"));
    const firstRow = screen.getAllByRole("row")[1];
    await userEvent.click(screen.getByRole("button", { name: "Xem thêm" }));
    await screen.findByText("Đã tải thêm 1 skill");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/skills?sort=stars&cursor=c%201",
      expect.anything(),
    );
    expect(names()).toEqual(["a", "b", "c"]);
    expect(screen.getAllByRole("row")[1]).toBe(firstRow);
    expect(screen.queryByRole("button")).toBeNull();

    unmount();
    const back = render(ui("/skills?sort=stars"));
    expect(names()).toEqual(["a", "b", "c"]);

    back.unmount();
    render(ui("/skills?sort=stars", ["new", "a"]));
    expect(names()).toEqual(["new", "a"]);
  });

  it("keeps the rows and offers a retry when the next page fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ error: { code: "INTERNAL" } }, { status: 500 }))
      .mockResolvedValueOnce(Response.json({ items: [skill("c")], nextCursor: null }));
    vi.stubGlobal("fetch", fetchMock);
    render(ui("/skills"));
    await userEvent.click(screen.getByRole("button", { name: "Xem thêm" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(names()).toEqual(["a", "b"]);
    await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    await screen.findByText("Đã tải thêm 1 skill");
    expect(names()).toEqual(["a", "b", "c"]);
  });
});
