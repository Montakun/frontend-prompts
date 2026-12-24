import { expect, test, type Page } from "@playwright/test";

// The guided tour of a first visit (2026-12-22). The clock is fixed to a day without an effect.
test.use({ storageState: { cookies: [], origins: [] } });
const QUIET_DAY = new Date("2027-07-01T05:00:00Z");

const tour = (page: Page) => page.locator("dialog.tour");
const at = (page: Page, step: string) => expect(tour(page)).toHaveAttribute("data-step", step);
const mocBox = async (page: Page) => (await page.locator(".tour-moc").boundingBox())!;

test("T-TO-01 Mộc welcomes a new visitor in English and shows each part of the page", async ({
  page,
  isMobile,
}) => {
  await page.clock.setSystemTime(QUIET_DAY);
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await at(page, "welcome");
  await expect(tour(page).getByRole("heading")).toHaveText("Hi, I'm Mộc. Welcome to Montakun!");

  // Nothing moves on by itself.
  await page.waitForTimeout(1_500);
  await at(page, "welcome");
  await tour(page).getByRole("button", { name: "Show me around" }).click();

  const steps = ["card", "filters", "search", isMobile ? "menu" : "skills", "post"];
  const view = page.viewportSize()!;
  let before = await mocBox(page);
  for (const [i, step] of steps.entries()) {
    await at(page, step);
    const moc = await mocBox(page);
    expect(Math.hypot(moc.x - before.x, moc.y - before.y), `Mộc moved for ${step}`).toBeGreaterThan(
      20,
    );
    before = moc;
    for (const part of [".tour-moc", ".tour-bubble"]) {
      const b = (await page.locator(part).boundingBox())!;
      expect(b.x, `${part} at ${step}`).toBeGreaterThanOrEqual(0);
      expect(b.y, `${part} at ${step}`).toBeGreaterThanOrEqual(-8);
      expect(b.x + b.width).toBeLessThanOrEqual(view.width + 1);
      expect(b.y + b.height).toBeLessThanOrEqual(view.height + 1);
    }
    // Next, or a click anywhere on the page.
    if (i % 2) await page.mouse.click(5, view.height / 2);
    else await tour(page).getByRole("button", { name: "Next" }).click();
  }
  await at(page, "home");
  await tour(page).getByRole("button", { name: "Start exploring" }).click();
  await expect(tour(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Open Mộc, the assistant" })).toBeVisible();

  await page.reload();
  await page.waitForTimeout(3_000);
  await expect(tour(page)).toBeHidden();
});

test("T-TO-02 Escape skips it, and the assistant starts it again from another page", async ({
  page,
}) => {
  await page.clock.setSystemTime(QUIET_DAY);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/skills");
  await page.waitForTimeout(2_500);
  await expect(tour(page)).toBeHidden();
  await page.goto("/en");
  await at(page, "welcome");
  await page.keyboard.press("Escape");
  await expect(tour(page)).toBeHidden();

  await page.goto("/en/skills");
  await page.getByRole("button", { name: "Open Mộc, the assistant" }).click();
  await page.getByRole("button", { name: "Show me around the site" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await at(page, "welcome");
  await page.keyboard.press("ArrowRight");
  await at(page, "card");
  await page.keyboard.press("ArrowLeft");
  await at(page, "welcome");
});

test("T-TO-03 on a festive day the tour comes first, then the opening plays", async ({ page }) => {
  await page.clock.setSystemTime(new Date("2026-12-24T05:00:00Z"));
  await page.goto("/en");
  await at(page, "welcome");
  await expect(page.getByTestId("festive-canvas")).toHaveCount(0);
  await tour(page).getByRole("button", { name: "Show me around" }).click();
  await at(page, "card");
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(120);
  await expect(page.locator(".festive-skip")).toHaveCount(0);
  await tour(page).getByRole("button", { name: "Skip" }).click();
  await expect(tour(page)).toBeHidden();
  await expect(page.locator(".festive-skip")).toBeVisible();
  // It keeps playing: the way back to the top must not count as a scroll that ends it.
  await page.waitForTimeout(1_200);
  await expect(page.locator(".festive-skip")).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5);
});

test("T-TO-04 a new visitor on another page gets snow, and the opening after the tour", async ({
  page,
}) => {
  await page.clock.setSystemTime(new Date("2026-12-24T05:00:00Z"));
  await page.goto("/en/skills");
  await expect(page.getByTestId("festive-canvas")).toBeVisible();
  await page.waitForTimeout(1_500);
  await expect(page.locator(".festive-skip")).toHaveCount(0);
  await page.locator("header").getByRole("link", { name: /home/ }).click();
  await at(page, "welcome");
  await expect(page.getByTestId("festive-canvas")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".festive-skip")).toBeVisible();
});

test("T-TO-05 the tour waits for a feed that is in the page but not shown yet", async ({
  page,
}) => {
  await page.clock.setSystemTime(QUIET_DAY);
  await page.goto("/en", { waitUntil: "commit" });
  const hide = await page.addStyleTag({ content: "main { display: none }" });
  await expect(page.locator(".feed article").first()).toBeAttached();
  await page.waitForTimeout(2_500);
  await expect(tour(page)).toBeHidden();
  await hide.evaluate((el) => (el as HTMLElement).remove());
  await at(page, "welcome");
  await expect(tour(page).getByText("1/7")).toBeVisible();
});

test("T-LA-01 the bare address is English, and Vietnamese only for someone who picked it", async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: "vi-VN" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await page.goto("/en/skills");
  await page.getByRole("link", { name: "Có", exact: true }).click();
  await expect(page).toHaveURL(/\/vi\/skills$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/vi$/);
  await context.close();
});
