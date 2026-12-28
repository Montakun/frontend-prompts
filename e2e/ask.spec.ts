import { expect, test } from "@playwright/test";
import { signIn, USERS } from "./helpers";

// Mộc, the assistant (2026-12-20): suggestions for guests, an answer with citations when signed in.

test("T-AS-01 guests get matching prompts from the assistant, without an answer", async ({
  page,
}) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Open Mộc, the assistant" }).click();
  const chat = page.getByRole("dialog", { name: "Mộc" });
  await expect(chat).toBeVisible();
  await chat.getByLabel("What do you want to make?").fill("lantern seller portrait at night");
  await chat.getByRole("button", { name: "Send question" }).click();
  await expect(chat.getByRole("heading", { name: "Prompts" })).toBeVisible();
  await expect(chat.getByRole("link", { name: /Hội An lantern seller/ })).toBeVisible();
  await expect(chat.getByText(/Sign in to get an answer/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(chat).toBeHidden();
  await expect(page.getByRole("button", { name: "Open Mộc, the assistant" })).toBeFocused();
});

test("T-AS-02 a signed-in question gets an answer and uses one free answer", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "uses the shared backend's daily count: desktop only");
  await signIn(page, USERS.poster);
  await page.goto("/en");
  await page.getByRole("button", { name: "Open Mộc, the assistant" }).click();
  const chat = page.getByRole("dialog", { name: "Mộc" });
  await expect(chat.getByText(/10\/10 free answers left today/)).toBeVisible();
  await chat.getByRole("button", { name: "Poster for a music festival, minimal" }).click();
  await expect(chat.getByText(/Mock reply to:/)).toBeVisible();
  await expect(chat.getByRole("heading", { name: "Prompts" })).toBeVisible();
  await expect(chat.getByText(/9\/10 free answers left today/)).toBeVisible();
});

test("T-AS-03 the window sits beside the page on desktop and over it on phones", async ({
  page,
  isMobile,
}) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Open Mộc, the assistant" }).click();
  const chat = page.getByRole("dialog", { name: "Mộc" });
  await expect(chat).toBeVisible();
  expect(await chat.evaluate((d) => d.matches(":modal"))).toBe(isMobile);
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await overflow()).toBe(0);
  if (!isMobile) {
    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  }
  await chat.getByRole("button", { name: "Close" }).click();
  await expect(chat).toBeHidden();
});

test("T-AS-04 a vague description gets one free question back, then an answer", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "uses the shared backend's daily count: desktop only");
  await signIn(page, USERS.creator);
  await page.goto("/en");
  await page.getByRole("button", { name: "Open Mộc, the assistant" }).click();
  const chat = page.getByRole("dialog", { name: "Mộc" });
  await chat.getByLabel("What do you want to make?").fill("something for work");
  await chat.getByRole("button", { name: "Send question" }).click();
  await expect(chat.getByText("Do you need a picture or a video?")).toBeVisible();
  await expect(chat.getByText(/10\/10 free answers left today/)).toBeVisible();
  await expect(chat.getByRole("heading", { name: "Prompts" })).toBeHidden();
  await expect(chat.getByRole("button", { name: "Suggest something now" })).toBeVisible();
  await chat.getByRole("button", { name: "A video" }).click();
  await expect(chat.getByText(/Mock reply to:/)).toBeVisible();
  await expect(chat.getByRole("heading", { name: "Prompts" })).toBeVisible();
  await expect(chat.getByText(/9\/10 free answers left today/)).toBeVisible();
});
