import { expect, test } from "@playwright/test";
import { signIn, USERS } from "./helpers";

test("a prompt says what it takes to use it, on its card and on its page", async ({ page }) => {
  await signIn(page, USERS.poster);
  const post = async (title: string, promptText: string, needs?: string) => {
    const res = await page.request.post("/api/prompts", {
      data: { kind: "agent", title, promptText, lang: "en", model: "Claude", needs, publish: true },
    });
    expect(res.status(), await res.text()).toBe(201);
    return (await res.json()) as { slug: string };
  };
  const key = await post("Places finder", "Find a cafe nearby. Get an API key at example.com.");
  await post("Reminder writer", "Rewrite the text I paste as a polite payment reminder.");
  await post("Chosen by hand", "Rewrite the text I paste as a short poem.", "tool");

  await page.goto("/en/search?q=Places+finder");
  const card = page.locator("article", { hasText: "Places finder" }).first();
  await expect(card.getByText("Needs an API key")).toBeVisible();
  await page.goto("/vi/search?q=Reminder+writer");
  await expect(
    page.locator("article", { hasText: "Reminder writer" }).first().getByText("Chỉ cần chat"),
  ).toBeVisible();
  await page.goto("/vi/search?q=Chosen+by+hand");
  await expect(
    page.locator("article", { hasText: "Chosen by hand" }).first().getByText("Cần công cụ riêng"),
  ).toBeVisible();

  await page.goto(`/en/p/${key.slug}`);
  await expect(page.getByText("You need an API key from a service")).toBeVisible();
});
