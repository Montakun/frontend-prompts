import { expect, test } from "@playwright/test";

// Christmas on every page (2026-12-22). The clock is fixed, so this passes all year.
const CHRISTMAS_EVE = new Date("2026-12-24T05:00:00Z");
const canvas = "festive-canvas";

test("T-FE-01 the opening plays once a day and a click skips it", async ({ page }) => {
  await page.clock.setFixedTime(CHRISTMAS_EVE);
  await page.goto("/en");
  const skip = page.getByRole("button", { name: "Skip", exact: true });
  await expect(skip).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-festive", "noel");
  await expect(page.getByText("Merry Christmas!")).toBeVisible();
  await skip.click();
  await expect(skip).toBeHidden();
  await expect(page.getByTestId(canvas)).toBeVisible();

  await page.reload();
  await expect(page.getByTestId(canvas)).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(skip).toBeHidden();
});

test("T-FE-02 effects stay off once turned off, on every page", async ({ page }) => {
  await page.clock.setFixedTime(CHRISTMAS_EVE);
  await page.goto("/en");
  await expect(page.getByTestId(canvas)).toBeVisible();
  // The button moves with the feed that loads under it: press it, do not aim at it.
  await page.getByRole("contentinfo").getByText("Turn effects off").dispatchEvent("click");
  await expect(page.getByTestId(canvas)).toBeHidden();
  await page.reload();
  await expect(page.getByRole("contentinfo").getByText("Turn effects on")).toBeAttached();
  await expect(page.getByTestId(canvas)).toBeHidden();
  await page.goto("/en/leaderboard");
  await expect(page.getByRole("contentinfo").getByText("Turn effects on")).toBeAttached();
  await expect(page.getByTestId(canvas)).toBeHidden();
});

test("T-FE-03 no motion with prefers-reduced-motion, and nothing outside the dates", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(CHRISTMAS_EVE);
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("data-festive", "noel");
  await expect(page.getByTestId(canvas)).toBeHidden();

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.setFixedTime(new Date("2027-07-01T05:00:00Z"));
  await page.goto("/en");
  await expect(page.getByRole("contentinfo")).toBeAttached();
  await expect(page.locator("html")).not.toHaveAttribute("data-festive");
  await expect(page.getByText("Turn effects off")).toHaveCount(0);
});

test("T-FE-04 an effect that is not approved stays off the website", async ({ page }) => {
  // The first day of Tết 2027. Change this day when Tết is approved.
  await page.clock.setFixedTime(new Date("2027-02-06T05:00:00Z"));
  await page.goto("/en");
  await expect(page.getByRole("contentinfo")).toBeAttached();
  await expect(page.locator("html")).not.toHaveAttribute("data-festive");
  await expect(page.getByTestId(canvas)).toHaveCount(0);
});

test("T-FE-05 an open header menu lies above the effect", async ({ page }) => {
  await page.clock.setFixedTime(CHRISTMAS_EVE);
  await page.goto("/en");
  await expect(page.getByTestId(canvas)).toBeVisible();
  const layer = (selector: string) =>
    page.locator(selector).evaluate((el) => Number(getComputedStyle(el).zIndex));
  const header = '[data-ledge="header"]';
  expect(await layer(".festive-canvas")).toBeGreaterThan(await layer(header));
  // Phones and narrow windows have the menu; wide ones have the search in the bar itself.
  await page.setViewportSize({ width: 700, height: 800 });
  await page.locator(`${header} [aria-expanded="false"]:visible`).last().click();
  await expect(page.locator(`${header} [aria-expanded="true"]`)).toBeVisible();
  expect(await layer(".festive-canvas")).toBeLessThan(await layer(header));
});

test("T-FE-06 other pages have the effect too, and forms open without the opening", async ({
  page,
}) => {
  await page.clock.setFixedTime(CHRISTMAS_EVE);
  const skip = page.getByRole("button", { name: "Skip", exact: true });
  await page.goto("/en/feedback");
  await expect(page.locator("html")).toHaveAttribute("data-festive", "noel");
  await expect(page.getByTestId(canvas)).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(skip).toBeHidden();

  await page.goto("/en/leaderboard");
  await expect(skip).toBeVisible();
});
