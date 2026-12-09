import { expect, test } from "@playwright/test";
import { makePng } from "../src/test/png-fixture";
import { feedTickets, printTicket, signIn, USERS } from "./helpers";

// These journeys change data on the shared backend, so they run once (desktop) and in order.
test.describe.configure({ mode: "serial" });
test.skip(({ isMobile }) => isMobile, "mutating journeys run on the desktop project only");

const DETAIL = "/en/p/hoi-an-lantern-seller-at-blue-hour-481";
const stamp = () => Date.now().toString(36);

test("T-AU-01 dev sign-in shows the header Credit count to the owner only", async ({ page }) => {
  await page.goto("/en/sign-in");
  await page.getByRole("button", { name: /Minh Thư/ }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("header [data-credit]")).toBeVisible();
  // Someone else's profile never shows Credit, even signed in.
  await page.goto("/en/u/quanghuy");
  await expect(page.locator("main .tem, main [data-credit]")).toHaveCount(0);
});

test("T-SO-01 T-SO-02 like and save a ticket, then find it under Saved", async ({ page }) => {
  await signIn(page, USERS.creator);
  await page.goto(DETAIL);
  const like = page.locator("main").getByRole("button", { name: /like,/i }).first();
  const before = await like.getAttribute("aria-pressed");
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", before === "true" ? "false" : "true");

  const save = page.getByRole("button", { name: /^(Save|Remove from saved)/i }).first();
  if ((await save.getAttribute("aria-pressed")) === "true") {
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "false");
  }
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.goto("/en/u/minhthu?tab=saved");
  await expect(page.locator("main article", { hasText: "Hội An lantern" }).first()).toBeVisible();
});

test("T-SO-03 comment on a ticket", async ({ page }) => {
  await signIn(page, USERS.creator);
  await page.goto(DETAIL);
  const body = `How many steps did this take? ${stamp()}`;
  await page.getByLabel("Your comment").fill(body);
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByText(body)).toBeVisible();
  await page.reload();
  await expect(page.getByText(body)).toBeVisible();
});

test("T-SO-04 follow a creator", async ({ page }) => {
  await signIn(page, USERS.creator);
  await page.goto("/en/u/lananh");
  const follow = page.getByRole("button", { name: /(Follow|Unfollow) / }).first();
  const before = await follow.getAttribute("aria-pressed");
  await follow.click();
  await expect(follow).toHaveAttribute("aria-pressed", before === "true" ? "false" : "true");
});

test("T-CR-04 T-UC-06 the wallet shows stamps to the owner, with no way to cash out", async ({
  page,
}) => {
  await signIn(page, USERS.creator);
  await page.goto("/en/me/credits");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your stamps");
  await expect(page.getByText("Available").first()).toBeVisible();
  await expect(page.getByTestId("wallet-footer")).toContainText("can't be exchanged for money");
  await expect(
    page.getByRole("button", { name: /withdraw|cash out|transfer|exchange/i }),
  ).toHaveCount(0);
});

test("T-PO-01 T-PO-02 T-MD-01 T-UC-02 post a ticket from a PNG and see it on the feed", async ({
  page,
}) => {
  await signIn(page, USERS.poster);
  const title = `Rice terraces at dawn ${stamp()}`;
  const png = makePng(
    [
      {
        type: "tEXt",
        key: "parameters",
        text: "rice terraces at dawn, mist, drone shot\nNegative prompt: blurry\nSteps: 28, Sampler: DPM++ 2M, CFG scale: 6.5, Seed: 424242, Size: 64x48, Model: sdxl_base",
      },
    ],
    64,
    48,
  );
  await page.goto("/en/post");
  await page.locator('input[type="file"]').setInputFiles({
    name: "terraces.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(page.getByText("terraces.png uploaded")).toBeAttached({ timeout: 15_000 });
  await expect(page.getByText(/Found generation settings in terraces.png/)).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  // The PNG metadata filled the recipe.
  await expect(page.getByLabel("Prompt", { exact: true })).toHaveValue(/rice terraces at dawn/);
  await expect(page.getByLabel("Seed")).toHaveValue("424242");
  await page.locator("label", { hasText: "IMAGE" }).click();
  await page.getByLabel("Title").fill(title);
  await page.locator("label", { hasText: /^(Yes, )?English$/ }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  await expect(page.getByText(/Expected number Nº \d{6}/)).toBeVisible();
  await page.getByRole("button", { name: "Print the ticket" }).click();
  await expect(page).toHaveURL(/\/en\/p\//, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);

  await page.goto("/en");
  await expect(feedTickets(page).filter({ hasText: title }).first()).toBeVisible();
});

test("T-MO-03 T-UC-05 admin hides a reported ticket", async ({ page, browser }) => {
  // A fresh ticket from one user, reported by another, so the test does not depend on seed state.
  await signIn(page, USERS.poster);
  const title = `Night market lanterns ${stamp()}`;
  const printed = await printTicket(page, makePng([], 64, 48), title);
  expect(printed.status).toBe("published");

  const reporter = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const rp = await reporter.newPage();
  await signIn(rp, USERS.creator);
  await rp.goto(`/en/p/${printed.slug}`);
  await rp.getByRole("button", { name: "Report" }).click();
  await rp.getByRole("dialog").getByText("Spam or advertising").click();
  await rp.getByRole("button", { name: "Send report" }).click();
  await expect(rp.getByText(/Thanks\. The desk will look at it/)).toBeVisible();
  await reporter.close();

  await signIn(page, USERS.admin);
  await page.goto("/en/admin?view=reports");
  const item = page.getByTestId("admin-item").filter({ hasText: title });
  await expect(item).toBeVisible();
  await item.getByLabel("Note for the audit log").fill("E2E: spam report confirmed");
  await item.getByRole("button", { name: "Hide" }).click();
  // Handled: the report is closed and the ticket leaves the queue.
  await expect(item).toHaveCount(0);

  // Gone from the public feed and the public page.
  await page.context().clearCookies();
  await page.goto("/en");
  await expect(feedTickets(page).filter({ hasText: title })).toHaveCount(0);
  const res = await page.request.get(`/en/p/${printed.slug}`);
  expect(res.status()).toBe(404);
});

test("T-AU-04 sign out returns to the feed as a visitor", async ({ page }) => {
  await signIn(page, USERS.creator);
  await page.goto("/en/u/minhthu");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("header .tem")).toHaveCount(0);
});

test("T-PO-03 a post draft autosaves after 5 s and survives a reload", async ({
  page,
  browser,
}) => {
  await signIn(page, USERS.poster);
  const title = `Draft in the rain ${stamp()}`;
  await page.goto("/en/post");
  await page.locator('input[type="file"]').setInputFiles({
    name: "draft.png",
    mimeType: "image/png",
    buffer: makePng([], 64, 48),
  });
  await expect(page.getByText("draft.png uploaded")).toBeAttached({ timeout: 15_000 });
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByLabel("Title").fill(title);

  // The 5 s timer saves to the server (publish:false) and the status line says so.
  await expect(page.getByRole("status").filter({ hasText: /^Draft saved/ })).toBeVisible({
    timeout: 15_000,
  });

  // Server side: the draft is listed for its author and is not public.
  const mine = await page.request.get("/api/me/prompts?status=draft");
  expect(mine.ok()).toBeTruthy();
  const { items } = (await mine.json()) as { items: { slug: string; title: string }[] };
  const saved = items.find((i) => i.title === title);
  expect(saved, "draft listed under GET /me/prompts?status=draft").toBeTruthy();
  await page.context().clearCookies();
  await page.goto("/en");
  await expect(feedTickets(page).filter({ hasText: title })).toHaveCount(0);

  // Same browser: reload restores the form.
  await signIn(page, USERS.poster);
  await page.goto("/en/post");
  await expect(page.getByText("We restored your unsaved draft.")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByLabel("Title")).toHaveValue(title);

  // Fresh browser (no localStorage): resuming from the server draft shows the same data.
  const other = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const op = await other.newPage();
  await signIn(op, USERS.poster);
  await op.goto(`/en/post?draft=${saved!.slug}`);
  await op.getByRole("button", { name: "Next", exact: true }).click();
  await expect(op.getByLabel("Title")).toHaveValue(title);
  await other.close();
});

test("T-AU-03 delete account needs the exact handle, then the account is gone", async ({
  page,
}) => {
  // moinhat is the seed's disposable "new user"; no other test depends on it.
  const handle = "moinhat";
  await signIn(page, handle);
  await page.goto("/en/me/settings");
  const confirm = page.getByLabel(`Type your handle ${handle} to confirm`);
  const del = page.getByRole("button", { name: "Delete my account" });
  await expect(del).toBeDisabled();
  await confirm.fill("wrong");
  await expect(del).toBeDisabled();
  await confirm.fill(handle);
  await expect(del).toBeEnabled();
  await del.click();

  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("header .tem")).toHaveCount(0);
  // Session is cleared and the profile is gone.
  const me = await page.request.get("/api/me");
  expect(((await me.json()) as { viewer: unknown }).viewer).toBeNull();
  expect((await page.request.get(`/en/u/${handle}`)).status()).toBe(404);
  const again = await page.request.post("/api/dev/sign-in", { data: { handle } });
  expect(again.status()).toBe(404);
});
