import { expect, test, type Page } from "@playwright/test";
import { signIn, USERS } from "./helpers";

/** Console errors from the app and React (network 4xx lines are reported by their own tests). */
function collectConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) {
      errors.push(m.text());
    }
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

const header = (page: Page) => page.locator("header");

// Regression: client navigation to the Leaderboard raised React's dev error "This library called
// use() to suspend in a previous render but did not call use() when it finished". Root cause was
// the @modal/[...rest] catch-all: the router's predicted tree disagreed with the server's, so
// Next refetched the whole page mid-render. The journey below hit it reliably before the fix.
test("client navigation to the Leaderboard logs no console errors", async ({ page, isMobile }) => {
  test.skip(isMobile, "the header nav and language switch are desktop-only");
  const errors = collectConsoleErrors(page);
  await signIn(page, USERS.creator);
  await page.goto("/en/post");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Language switch (client navigation), then Explore → Leaderboard → period tabs → back to English.
  await header(page).getByRole("link", { name: "Tiếng Việt" }).click();
  await expect(page).toHaveURL(/\/vi\/post$/);
  await header(page).getByRole("navigation").getByRole("link", { name: "Khám phá" }).click();
  await expect(page).toHaveURL(/\/vi$/);
  await header(page).getByRole("link", { name: "Bảng xếp hạng" }).click();
  await expect(page).toHaveURL(/\/vi\/leaderboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bảng xếp hạng");
  await page.getByRole("navigation", { name: "Khoảng thời gian" }).getByText("Tháng này").click();
  await expect(page).toHaveURL(/period=month/);
  await header(page).getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/leaderboard\?period=month$/);
  await header(page).getByRole("link", { name: "Skills" }).click();
  await expect(page).toHaveURL(/\/en\/skills$/);
  await header(page).getByRole("link", { name: "Leaderboard" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Leaderboard");
  // Let late renders (deferred segments, dev warnings) flush before asserting.
  await page.waitForTimeout(1_000);
  expect(errors).toEqual([]);
});

test("a ticket modal closes when you navigate away from it", async ({ page, isMobile }) => {
  test.skip(isMobile, "the header nav is desktop-only");
  const errors = collectConsoleErrors(page);
  await page.goto("/en");
  await page.locator(".feed article").first().getByRole("link").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // A link inside the modal (author or skill) is a soft navigation away from /p/….
  await page.getByRole("dialog").locator('a[href*="/u/"]').first().click();
  await expect(page).toHaveURL(/\/en\/u\//);
  await expect(page.getByRole("dialog")).toBeHidden();
  await header(page).getByRole("link", { name: "Leaderboard" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Leaderboard");
  await page.waitForTimeout(1_000);
  expect(errors).toEqual([]);
});
