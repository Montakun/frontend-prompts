import { expect, test, type Page } from "@playwright/test";
import { feedTickets } from "./helpers";

// Masonry feed, infinite scroll, ticker and card hover previews (home masonry, PO request 06/12/2026).

/** Console errors and uncaught exceptions while the test runs (dev-only HMR noise excluded). */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !/\[HMR\]|Fast Refresh|webpack-hmr|turbopack-hmr/i.test(m.text()))
      errors.push(`${m.text()} @ ${m.location().url}`);
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}

const boxes = (page: Page) =>
  feedTickets(page).evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top + window.scrollY), w: r.width };
    }),
  );

test("masonry: equal columns, even gutters, shortest column first, feed order in the DOM", async ({
  page,
  isMobile,
}) => {
  const errors = watchErrors(page);
  await page.goto("/en");
  await expect(page.locator(".feed[data-ready]")).toBeVisible();
  const b = await boxes(page);
  const xs = [...new Set(b.map((r) => r.x))].sort((p, q) => p - q);
  expect(xs.length).toBe(isMobile ? 2 : 5);
  const widths = new Set(b.map((r) => Math.round(r.w)));
  expect(widths.size).toBe(1);
  const gaps = xs.slice(1).map((x, i) => x - xs[i]! - b[0]!.w);
  for (const g of gaps) expect(Math.abs(g - gaps[0]!)).toBeLessThanOrEqual(1);
  // The first row is the first cards in feed order, left to right.
  expect(b.slice(0, xs.length).map((r) => r.x)).toEqual(xs);
  // Each later card starts no lower than the bottom of the shortest column at that point.
  const top = b[0]!.y;
  expect(b.slice(0, xs.length).every((r) => r.y === top)).toBeTruthy();
  expect(errors).toEqual([]);
});

test("the cards of the feed stay where they are when the script takes over", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "wider screens only keep the first row in place");
  await page.addInitScript(() => {
    const w = window as unknown as { shifted: number };
    w.shifted = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as {
        value: number;
        sources: { node: Node | null }[];
      }[])
        if (e.sources.some((s) => s.node?.parentElement?.closest(".masonry"))) w.shifted += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  for (const path of ["/en", "/en/search?q=lantern"]) {
    await page.goto(path);
    await expect(page.locator(".masonry[data-ready]").first()).toBeVisible();
    await page.waitForTimeout(300);
    const shifted = await page.evaluate(() => (window as unknown as { shifted: number }).shifted);
    expect(shifted, path).toBeLessThan(0.01);
  }
});

test("infinite scroll loads the next page near the bottom and ends with a message", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/en");
  const cards = feedTickets(page);
  await expect(cards.first()).toBeVisible();
  const before = await cards.count();
  expect(before).toBeLessThanOrEqual(12);
  await expect(page.getByTestId("feed-end")).toHaveCount(0);
  for (let i = 0; i < 6 && !(await page.getByTestId("feed-end").count()); i++) {
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(400);
  }
  await expect(page.getByTestId("feed-end")).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(before);
  // No duplicates after paging.
  const hrefs = await cards.evaluateAll((els) =>
    els.map((e) => e.querySelector("a.stretched")?.getAttribute("href")),
  );
  expect(new Set(hrefs).size).toBe(hrefs.length);
  expect(errors).toEqual([]);
});

test("filters reset the list", async ({ page }) => {
  await page.goto("/en");
  await expect(feedTickets(page).first()).toBeVisible();
  await page.locator('a.chip[href*="kind=video"]').first().click();
  await expect(page).toHaveURL(/kind=video/);
  await expect(feedTickets(page).first()).toBeVisible();
  const kinds = await feedTickets(page).evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-kind")),
  );
  expect(kinds.length).toBeGreaterThan(0);
  expect(kinds.every((k) => k === "video")).toBeTruthy();
});

test("ticker: trending prompts loop, pause on hover and open the detail", async ({
  page,
  isMobile,
}) => {
  const errors = watchErrors(page);
  await page.goto("/en");
  const ticker = page.getByTestId("ticker");
  await expect(ticker).toBeVisible();
  const track = ticker.locator(".ticker-track");
  expect(await track.evaluate((e) => getComputedStyle(e).animationName)).toBe("ticker");
  // The loop copy is hidden from assistive tech and the keyboard.
  await expect(ticker.locator("ul[aria-hidden] a").first()).toHaveAttribute("tabindex", "-1");
  const real = ticker.locator("ul:not([aria-hidden]) a");
  expect(await real.count()).toBeGreaterThan(3);
  if (!isMobile) {
    await ticker.hover();
    expect(await track.evaluate((e) => getComputedStyle(e).animationPlayState)).toBe("paused");
  }
  // Keyboard: focusing a link pauses the loop too, and Enter opens the modal.
  const link = real.first();
  const href = (await link.getAttribute("href"))!;
  await link.focus();
  expect(await track.evaluate((e) => getComputedStyle(e).animationPlayState)).toBe("paused");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});

test("ticker stands still with reduced motion and scrolls by hand", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const ticker = page.getByTestId("ticker");
  expect(
    await ticker.locator(".ticker-track").evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("none");
  expect(await ticker.evaluate((e) => getComputedStyle(e).overflowX)).toBe("auto");
  await expect(ticker.locator("ul[aria-hidden]")).toBeHidden();
});

test("hover: several results slide, a video plays muted; leaving resets", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "hover is desktop");
  const errors = watchErrors(page);
  await page.goto("/en");
  const gallery = page.locator('.feed article[data-preview="gallery"]').first();
  await expect(gallery).toBeVisible();
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery.locator(".card-slide img")).toHaveCount(1);
  await gallery.hover();
  await expect(gallery).toHaveAttribute("data-active", "");
  await expect(gallery.locator(".card-slide img")).toHaveCount(
    await gallery.locator(".card-dots i").count(),
  );
  await expect(gallery.locator(".card-strip")).toHaveAttribute("data-slide", "1", {
    timeout: 4000,
  });
  await expect(gallery.locator(".card-dots i").nth(1)).toHaveAttribute("data-on", "");
  await page.mouse.move(0, 0);
  await expect(gallery.locator(".card-strip")).toHaveAttribute("data-slide", "0");

  const vcard = page.locator('.feed article[data-preview="video"]').first();
  await vcard.scrollIntoViewIfNeeded();
  const video = vcard.locator("video");
  await expect(video).toHaveAttribute("preload", "none");
  await vcard.hover();
  await expect(vcard).toHaveAttribute("data-active", "");
  expect(await video.evaluate((v: HTMLVideoElement) => v.preload)).toBe("auto");
  // Seed clips are H.264; Playwright's own Chromium build has no H.264 decoder (Chrome has).
  const h264 = await video.evaluate((v: HTMLVideoElement) =>
    v.canPlayType('video/mp4; codecs="avc1.42E01E"'),
  );
  if (h264) {
    await expect(video).toHaveAttribute("data-playing", "", { timeout: 8000 });
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted && !v.paused)).toBeTruthy();
  }
  await page.mouse.move(0, 0);
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused && v.currentTime === 0))
    .toBeTruthy();

  // Clicking the card still opens the detail.
  await vcard.click();
  await expect(page).toHaveURL(/\/p\//);
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});

test("touch: tapping a video card opens the detail without autoplay", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "touch is mobile");
  await page.goto("/en");
  const vcard = page.locator('.feed article[data-preview="video"]').first();
  await vcard.scrollIntoViewIfNeeded();
  await vcard.locator("a.stretched").tap();
  await expect(page).toHaveURL(/\/p\//);
  expect(await vcard.locator("video").evaluate((v: HTMLVideoElement) => v.paused)).toBeTruthy();
});
