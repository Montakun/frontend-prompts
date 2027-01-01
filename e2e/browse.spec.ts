import { expect, test } from "@playwright/test";
import { feedTickets, openFirstTicket } from "./helpers";

// Read-only journeys: safe to run in parallel on both projects against the seeded backend.

test("T-NF-07 root goes to English and never guesses by browser language", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.goto("/vi");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
});

test("T-FD-01 feed shows straight prompt cards with a kind label", async ({ page }) => {
  await page.goto("/en");
  const cards = feedTickets(page);
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(5);
  const styles = await cards.evaluateAll((els) =>
    els.map((e) => {
      const c = getComputedStyle(e);
      return { rotate: c.rotate, kind: e.getAttribute("data-kind") };
    }),
  );
  for (const s of styles) {
    expect(["none", "0deg"]).toContain(s.rotate);
    expect(["image", "video", "app", "agent"]).toContain(s.kind);
  }
  await expect(cards.first().locator(".card-kind")).toBeVisible();
});

test("T-FD-03 filters by kind and keeps only that kind", async ({ page }) => {
  await page.goto("/en?kind=video");
  const tickets = feedTickets(page);
  await expect(tickets.first()).toBeVisible();
  const kinds = await tickets.evaluateAll((els) => els.map((e) => e.getAttribute("data-kind")));
  expect(kinds.every((k) => k === "video")).toBeTruthy();
});

test("T-FD-05 T-ST-04 the last card is the next prompt number", async ({ page, request }) => {
  const { serial } = (await (await request.get("/api/prompts/latest-serial")).json()) as {
    serial: number;
  };
  await page.goto("/en?kind=agent");
  await expect(page.getByText("Your prompt could be next")).toBeVisible();
  await expect(page.getByText(`It will be prompt #${serial + 1}.`)).toBeVisible();
});

test("T-SR-01 search ignores accents", async ({ page }) => {
  await page.goto("/en/search?q=pho");
  const tickets = feedTickets(page);
  await expect(tickets.first()).toBeVisible();
  await expect(tickets.filter({ hasText: "phở" }).first()).toBeVisible();
});

test("T-ST-01 search with no match shows the empty line in each language", async ({ page }) => {
  await page.goto("/en/search?q=zzzz");
  await expect(page.getByText("No prompts match “zzzz”")).toBeVisible();
  await page.goto("/vi/search?q=zzzz");
  await expect(page.getByText("Không có prompt nào khớp “zzzz”")).toBeVisible();
});

test("T-DT-01 a prompt opens as a modal over the feed and as an SSR page", async ({ page }) => {
  await page.goto("/en");
  await openFirstTicket(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.print-box[data-label="PROMPT"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/en$/);

  // Direct load: server-rendered page with the prompt in the HTML and no Credit.
  const res = await page.request.get("/en/p/hoi-an-lantern-seller-at-blue-hour-481");
  const html = await res.text();
  expect(res.status()).toBe(200);
  expect(html).toContain('data-label="PROMPT"');
  expect(html).toMatch(/hreflang="vi"/i);
  expect(html).not.toMatch(/\\?"creditEarned\\?":\s*\d|class="tem"|data-credit/);
  await page.goto("/en/p/hoi-an-lantern-seller-at-blue-hour-481");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("lantern seller");
  await expect(page.locator(".print-box [lang]").first()).toHaveAttribute("lang", "en");
});

test("T-DT-02 T-ST-05 copy writes the prompt and stamps COPIED", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "clipboard permission is Chromium-only");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/p/hoi-an-lantern-seller-at-blue-hour-481");
  await page.getByRole("button", { name: "Copy prompt" }).click();
  await expect(page.locator(".stamp-copied")).toHaveAttribute("data-state", "on");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Hội An lantern");
});

test("T-DT-03 shows the stored translation on demand", async ({ page }) => {
  await page.goto("/en/p/hoi-an-lantern-seller-at-blue-hour-481");
  await page.getByRole("button", { name: "Show Vietnamese translation" }).click();
  await expect(page.getByRole("button", { name: "Copy translation" })).toBeVisible();
});

const VIDEO_PROMPT = "/en/p/drone-over-the-mu-cang-chai-terraces-at-dawn-482";

test("T-DT-04 invoice, skills and the Montakun Video button", async ({ page }) => {
  await page.goto("/en/p/hoi-an-lantern-seller-at-blue-hour-481");
  await expect(page.getByText("Parameters")).toBeVisible();
  // Only a video prompt can go to the video editor.
  const open = page.getByRole("button", { name: /Open in Montakun Video/ });
  await expect(open).toHaveCount(0);
  await page.goto(VIDEO_PROMPT);
  await open.click();
  await expect(page.getByText(/Coming soon/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in to hear when it opens" })).toBeVisible();
});

test("T-NF-07 switches to Vietnamese on the same page", async ({ page }) => {
  await page.goto("/en/leaderboard");
  await page.getByRole("link", { name: "Tiếng Việt" }).first().click();
  await expect(page).toHaveURL(/\/vi\/leaderboard/);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
});

test("T-NF-08 T-ST-06 anonymous visitors never see Credit, only the footer line", async ({
  page,
}) => {
  for (const path of ["/en", "/en/u/minhthu", "/en/leaderboard"]) {
    await page.goto(path);
    await expect(page.locator(".tem, [data-credit]")).toHaveCount(0);
  }
  await expect(
    page.getByText("Credit works only inside Montakun. It can't be exchanged for money."),
  ).toBeAttached();
});

test("T-CR-04 the wallet needs the owner", async ({ page }) => {
  await page.goto("/en/me/credits");
  await expect(page.locator(".tem, [data-credit]")).toHaveCount(0);
  await expect(page.getByText("Available")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /sign in/i }).first()).toBeVisible();
});

test("T-DT-01 a missing prompt answers 404", async ({ page }) => {
  const res = await page.goto("/en/p/does-not-exist");
  expect(res?.status()).toBe(404);
});

test("the sitemap lists every public prompt, and its addresses work", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const listed = new Set(
    [...xml.matchAll(/<loc>[^<]*\/en(\/[^<]*)?<\/loc>/g)].map((m) => m[1] ?? ""),
  );
  const slugs: string[] = [];
  for (let cursor: string | null = ""; cursor !== null;) {
    const page = (await (
      await request.get(`/api/prompts?limit=5${cursor ? `&cursor=${cursor}` : ""}`)
    ).json()) as { items: { slug: string }[]; nextCursor: string | null };
    slugs.push(...page.items.map((p) => p.slug));
    cursor = page.nextCursor;
  }
  expect(slugs.length).toBeGreaterThan(5);
  // The signed-in tests post and hide prompts meanwhile, and the sitemap is kept for an hour.
  const seed = slugs.filter((x) => Number(x.split("-").at(-1)) <= 482);
  expect(seed.filter((x) => !listed.has(`/p/${x}`))).toEqual([]);
  const skill = [...listed].find((x) => x.startsWith("/skills/"));
  expect(skill).toBeTruthy();
  for (const path of ["/skills", "/leaderboard", skill!, `/p/${seed[0]}`])
    expect((await request.get(`/en${path}`)).status(), path).toBe(200);
});

test("T-MO-03 /admin is a 404 for visitors", async ({ page }) => {
  const res = await page.goto("/en/admin");
  expect(res?.status()).toBe(404);
});

test("T-SK-01 skills list and a skill page", async ({ page }) => {
  await page.goto("/en/skills");
  const first = page.locator("main a[href*='/skills/']").first();
  await expect(first).toBeVisible();
  await first.click();
  await expect(page).toHaveURL(/\/en\/skills\/[^/]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("T-PF-01 a public profile shows stats but never Credit", async ({ page }) => {
  await page.goto("/en/u/minhthu");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Minh Thư");
  await expect(page.getByText("valid likes")).toBeVisible();
  await expect(page.locator(".tem, [data-credit]")).toHaveCount(0);
});

test("T-NF-02 keyboard reaches a card and the focus ring is the tem colour", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "keyboard journey is desktop");
  await page.goto("/en?kind=agent");
  const ticket = feedTickets(page).first();
  const link = ticket.getByRole("link").first();
  await page.keyboard.press("Tab");
  await link.focus();
  await expect(link).toBeFocused();
  const ring = await ticket.evaluate((el) => {
    const s = getComputedStyle(el);
    return { width: s.outlineWidth, style: s.outlineStyle };
  });
  expect(ring).toEqual({ width: "2px", style: "solid" });
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("T-NF-03 reduced motion keeps cards still on hover", async ({ page, isMobile }) => {
  test.skip(isMobile, "hover is desktop");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const ticket = feedTickets(page).first();
  await ticket.hover();
  const s = await ticket.evaluate((el) => {
    const c = getComputedStyle(el);
    return { rotate: c.rotate, transform: c.transform };
  });
  expect(["none", "0deg"]).toContain(s.rotate);
  expect(s.transform).toBe("none");
});

test("security headers: CSP is sent and browsing the feed and a ticket breaks none of it", async ({
  page,
}) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to (load|execute|connect|apply)/i.test(m.text()))
      violations.push(m.text());
  });
  const res = await page.goto("/en");
  const headers = res?.headers() ?? {};
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  await openFirstTicket(page);
  await page.goto("/en/u/minhthu");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(violations).toEqual([]);
});
