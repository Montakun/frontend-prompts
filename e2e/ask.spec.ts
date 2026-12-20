import { expect, test } from "@playwright/test";
import { signIn, USERS } from "./helpers";

// The assistant drawer (2026-12-20): suggestions for guests, an answer with citations when signed in.

test("T-AS-01 guests get matching prompts from the assistant, without an answer", async ({
  page,
}) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Ask for prompts" }).click();
  const drawer = page.getByRole("dialog", { name: "What do you want to make?" });
  await expect(drawer).toBeVisible();
  await drawer.getByLabel("What do you want to make?").fill("lantern seller portrait at night");
  await drawer.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(drawer.getByRole("heading", { name: "Prompts" })).toBeVisible();
  await expect(drawer.getByRole("link", { name: /Hội An lantern seller/ })).toBeVisible();
  await expect(drawer.getByText(/Sign in to get an answer/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
});

test("T-AS-02 a signed-in question gets an answer and uses one free answer", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "uses the shared backend's daily count: desktop only");
  await signIn(page, USERS.poster);
  await page.goto("/en");
  await page.getByRole("button", { name: "Ask for prompts" }).click();
  const drawer = page.getByRole("dialog", { name: "What do you want to make?" });
  await expect(drawer.getByText(/free answers? left today/)).toBeVisible();
  await drawer.getByRole("button", { name: "Poster for a music festival, minimal" }).click();
  await expect(drawer.getByText(/Mock reply to:/)).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "Prompts" })).toBeVisible();
  await expect(drawer.getByText(/9 free answers left today/)).toBeVisible();
});
