import { expect, test } from "@playwright/test";
import { signIn, USERS } from "./helpers";

test.skip(({ isMobile }) => isMobile, "mutating journeys run on the desktop project only");

test("feedback goes from the footer to the admin, and insults are refused", async ({
  page,
  browser,
}) => {
  await signIn(page, USERS.creator);
  await page.goto("/en/leaderboard");
  await page.getByRole("contentinfo").getByRole("link", { name: "Send feedback" }).click();
  await expect(page).toHaveURL(/\/en\/feedback\?from=/);
  await expect(page.getByText("/en/leaderboard")).toBeVisible();

  const message = `The weekly list is hard to read ${Date.now().toString(36)}`;
  const field = page.getByRole("textbox", { name: "Your message" });
  await field.fill(`${message}, you idiots`);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("you idiots");
  await field.fill(message);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Thank you, we have your message.")).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await signIn(admin, USERS.admin);
  await admin.goto("/en/admin?view=feedback");
  const item = admin.getByTestId("feedback-item").filter({ hasText: message });
  await expect(item).toContainText("@minhthu");
  await item.getByRole("button", { name: "Mark as done" }).click();
  await expect(item).toHaveCount(0);
  await admin.goto("/en/admin?view=feedback&status=done");
  await expect(item).toBeVisible();
});

test("a guest is asked to sign in before writing", async ({ page }) => {
  await page.goto("/en/feedback");
  await expect(page.getByRole("link", { name: "Sign in to send feedback" })).toBeVisible();
});
