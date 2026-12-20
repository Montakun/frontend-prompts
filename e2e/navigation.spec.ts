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

/** Signed in, the language switch lives in the account menu (avatar + chevron). */
async function switchLanguage(page: Page, name: "English" | "Tiếng Việt") {
  await header(page).locator(`button[aria-haspopup="true"]`).click();
  await header(page).getByRole("link", { name }).click();
}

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
  await switchLanguage(page, "Tiếng Việt");
  await expect(page).toHaveURL(/\/vi\/post$/);
  await header(page).getByRole("navigation").getByRole("link", { name: "Khám phá" }).click();
  await expect(page).toHaveURL(/\/vi$/);
  await header(page).getByRole("link", { name: "Bảng xếp hạng" }).click();
  await expect(page).toHaveURL(/\/vi\/leaderboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bảng xếp hạng");
  await page.getByRole("navigation", { name: "Khoảng thời gian" }).getByText("Tháng này").click();
  await expect(page).toHaveURL(/period=month/);
  await switchLanguage(page, "English");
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

test("the small-screen Menu opens the sections, account and language", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "desktop has the nav and account menu in the header itself");
  const errors = collectConsoleErrors(page);
  await signIn(page, USERS.creator);
  await page.goto("/vi");
  const menu = header(page).getByRole("button", { name: "Menu" });
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await header(page).getByRole("link", { name: "Bảng xếp hạng" }).click();
  await expect(page).toHaveURL(/\/vi\/leaderboard$/);
  // Closes on navigation.
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await expect(header(page).getByRole("link", { name: "Cài đặt" })).toBeVisible();
  await header(page).getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/leaderboard$/);
  // Search drops a full-width field under the header.
  await header(page).getByRole("button", { name: "Search prompts" }).click();
  await page.getByRole("searchbox").fill("pho");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/search\?q=pho$/);
  await page.waitForTimeout(1_000);
  expect(errors).toEqual([]);
});
