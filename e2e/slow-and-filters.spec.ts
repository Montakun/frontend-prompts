import { expect, test } from "@playwright/test";
import { feedTickets } from "./helpers";

// Feedback of 2026-12-22: a slow connection, search by number, several models at once.

test("T-SR-02 #number finds that prompt", async ({ page }) => {
  await page.goto("/en/search?q=%23476");
  await expect(feedTickets(page)).toHaveCount(1);
  await expect(feedTickets(page).first()).toContainText("phở");
});

test("T-FD-06 several models: tick them in the list, then drop one with its chip", async ({
  page,
}) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Choose models" }).click();
  const list = page.getByRole("dialog", { name: "Choose models" });
  await list.getByRole("checkbox", { name: /flux 1\.1 pro/ }).check();
  await list.getByPlaceholder("Find a model").fill("kling");
  await list.getByRole("checkbox", { name: /kling 2\.5/ }).check();
  await list.getByRole("button", { name: "Show 2 models" }).click();
  await expect(page).toHaveURL(/model=flux[^&]*&model=kling/);
  await expect(feedTickets(page).first()).toBeVisible();
  for (const text of await feedTickets(page).allInnerTexts())
    expect(text.toLowerCase()).toMatch(/flux 1\.1 pro|kling 2\.5/);

  await page
    .getByRole("navigation", { name: "Model", exact: true })
    .getByRole("link", { name: "flux 1.1 pro" })
    .click();
  await expect(page).not.toHaveURL(/flux/);
  await expect(page).toHaveURL(/model=kling/);
});

test("T-NF-09 slow fonts: the words show at once and never move", async ({ page }) => {
  await page.route(/\.woff2/, async (route) => {
    await new Promise((done) => setTimeout(done, 2500));
    await route.continue().catch(() => {});
  });
  await page.goto("/en", { waitUntil: "commit" });
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toBeVisible();
  // The loading view hands over to the page here; the headline must stay where it was.
  const box = () => title.boundingBox({ timeout: 1000 }).catch(() => null);
  await expect.poll(box).not.toBeNull();
  await page.waitForTimeout(300);
  const before = await box();
  await page.waitForTimeout(3500);
  expect(await box()).toEqual(before);
});

test("T-NF-10 late fonts: the site still takes its own fonts, on this page and the next", async ({
  page,
}) => {
  await page.route(/\.woff2/, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue().catch(() => {});
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  /** The fonts that really drew the text; computed styles name the wanted font even when unused. */
  const drawnWith = async (selector: string) => {
    const { root } = await cdp.send("DOM.getDocument");
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    if (!nodeId) return "nothing";
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    return fonts.map((f) => (f.isCustomFont ? f.familyName : `system ${f.familyName}`)).join(", ");
  };
  await page.goto("/vi");
  await expect.poll(() => drawnWith("main p")).toMatch(/^Be Vietnam Pro[^,]*$/);

  await page.locator('a[href="/vi/privacy"]:visible').first().click();
  await expect(page).toHaveURL(/\/vi\/privacy$/);
  await expect.poll(() => drawnWith("main h1")).toMatch(/^Bricolage Grotesque[^,]*$/);
});

test("T-SR-03 the search box says that a number finds a prompt", async ({ page, request }) => {
  const { serial } = (await (await request.get("/api/prompts/latest-serial")).json()) as {
    serial: number;
  };
  await page.goto("/en/leaderboard");
  // Phones and narrow windows open the field with a button.
  const field = page.locator("header").getByRole("searchbox", { name: "Search prompts" });
  if (!(await field.isVisible()))
    await page.locator("header").getByRole("button", { name: "Search prompts" }).click();
  await field.click();
  await expect(page.getByText("A prompt number finds that one")).toBeVisible();
  await field.fill(String(serial));
  await page.getByRole("button", { name: `Find prompt #${serial}` }).click();
  await expect(page).toHaveURL(new RegExp(`/search\\?q=${serial}$`));
  await expect(feedTickets(page).first()).toBeVisible();

  await page.goto("/en/search?q=%23999999");
  await expect(page.getByText("There is no public prompt #999999.")).toBeVisible();
});
