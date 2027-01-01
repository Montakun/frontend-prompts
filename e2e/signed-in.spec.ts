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
  // In the list, not in the text box that still holds it while the comment is being sent.
  const posted = page.getByRole("listitem").filter({ hasText: body });
  await expect(posted).toBeVisible();
  await page.reload();
  await expect(posted).toBeVisible();
});

test("report that a prompt still works, and take it back", async ({ page }) => {
  await signIn(page, USERS.creator);
  await page.goto(DETAIL);
  const box = page.getByRole("region", { name: /^Last tried/ });
  await box.getByRole("button", { name: /^Still works/ }).click();
  await box.getByRole("combobox", { name: /Which model/ }).fill("Flux 2 Pro");
  // The suggestions cover the button until the field is left.
  await page.keyboard.press("Escape");
  await box.getByRole("button", { name: "Send" }).click();
  await expect(box).toContainText("You said it still works with Flux 2 Pro.");
  await expect(box.locator("time")).toBeVisible();
  await box.getByRole("button", { name: "Take it back" }).click();
  await expect(box).toContainText("No try recorded yet.");
});

test("ask to hear when Montakun Video opens, and take it back", async ({ page }) => {
  await signIn(page, USERS.poster);
  const open = page.getByRole("button", { name: "Open in Montakun Video" });
  const visit = async () => {
    await page.goto("/en/p/drone-over-the-mu-cang-chai-terraces-at-dawn-482");
    await open.click();
  };
  await visit();
  await page.getByRole("button", { name: "Tell me when it opens" }).click();
  await expect(page.getByText("We will e-mail you once")).toBeVisible();
  await visit();
  await page.getByRole("button", { name: "Don't tell me" }).click();
  await expect(page.getByRole("button", { name: "Tell me when it opens" })).toBeVisible();
});

test("T-SO-04 follow a creator", async ({ page }) => {
  await signIn(page, USERS.creator);
  await page.goto("/en/u/lananh");
  const follow = page.getByRole("button", { name: /(Follow|Unfollow) / }).first();
  const before = await follow.getAttribute("aria-pressed");
  await follow.click();
  await expect(follow).toHaveAttribute("aria-pressed", before === "true" ? "false" : "true");
});

test("a translation is made when a reader asks, and is there for the next one", async ({
  page,
  browser,
}) => {
  await signIn(page, USERS.poster);
  const title = `Fog over the ferry ${stamp()}`;
  const { slug } = await printTicket(page, makePng([], 64, 48), title);
  const guest = await (await browser.newContext()).newPage();
  for (const reader of [guest, page]) {
    await reader.goto(`/en/p/${slug}`);
    const print = reader.getByRole("region", { name: "Prompt text" });
    await expect(print).not.toContainText("Machine translation");
    await reader.getByRole("button", { name: "Show Vietnamese translation" }).click();
    // The words of the backend's offline translator.
    await expect(print).toContainText(`[vi] ${title}`);
    await expect(print).toContainText("Machine translation");
    await expect(reader.getByRole("button", { name: "Copy translation" })).toBeVisible();
    await reader.getByRole("button", { name: "Hide translation" }).click();
    await expect(reader.getByRole("button", { name: "Copy prompt" })).toBeVisible();
  }
  await guest.context().close();
});

test("T-CR-04 T-UC-06 the wallet shows Credit to the owner, with no way to cash out", async ({
  page,
}) => {
  await signIn(page, USERS.creator);
  await page.goto("/en/me/credits");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your Credit");
  await expect(page.getByText("Available").first()).toBeVisible();
  await expect(page.getByTestId("wallet-footer")).toContainText("can't be exchanged for money");
  await expect(
    page.getByRole("button", { name: /withdraw|cash out|transfer|exchange/i }),
  ).toHaveCount(0);
});

test("a file chosen before the page is ready is still uploaded", async ({ page }) => {
  await signIn(page, USERS.poster);
  // Hold the scripts back: the form is on screen, but React is not running yet.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/en/post", { waitUntil: "commit" });
  await page.locator('input[type="file"]').setInputFiles({
    name: "early.png",
    mimeType: "image/png",
    buffer: makePng([], 64, 48),
  });
  release();
  await expect(page.getByText("early.png uploaded")).toBeAttached({ timeout: 15_000 });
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

  // The PNG metadata filled in the prompt and settings.
  await expect(page.getByRole("textbox", { name: "Prompt", exact: true })).toHaveValue(
    /rice terraces at dawn/,
  );
  await expect(page.getByRole("textbox", { name: /^Seed/ })).toHaveValue("424242");
  await page.locator("label", { hasText: "IMAGE" }).click();
  await page.getByRole("textbox", { name: "Title", exact: true }).fill(title);
  await page.locator("label", { hasText: /^(Yes, )?English$/ }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  await expect(page.getByText(/It will be prompt #\d+\./)).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/p\//, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);

  // The home feed is shuffled, so a new prompt is looked up by its title.
  await page.goto(`/en/search?q=${encodeURIComponent(title)}`);
  await expect(feedTickets(page).filter({ hasText: title }).first()).toBeVisible();
});

test("T-PO-04 share form: required marks, help tips and model/skill suggestions", async ({
  page,
}) => {
  await signIn(page, USERS.poster);
  await page.goto("/en/post");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // Step 1: what to upload and the limits. Media is optional here (App and Agent prompts can be
  // text only), so Next moves on without an upload.
  await expect(page.getByText("What did the prompt make?")).toBeVisible();
  await expect(page.getByText("PNG, JPG, WebP, GIF, AVIF · up to 20 MB each")).toBeVisible();
  await expect(page.getByText("Optional for App and Agent prompts")).toBeVisible();
  await expect(page.locator('input[type="file"]')).not.toHaveAttribute("aria-required", "true");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Prompt & settings" })).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "form.png",
    mimeType: "image/png",
    buffer: makePng([], 64, 48),
  });
  await expect(page.getByText("form.png uploaded")).toBeAttached({ timeout: 15_000 });
  await expect(page.getByText("Cover", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  // Step 2: required fields match the backend (kind, title, prompt, model); the rest is optional.
  await expect(page.getByRole("heading", { name: "Prompt & settings" })).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Kind" })).toHaveAttribute(
    "aria-required",
    "true",
  );
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveAttribute(
    "aria-required",
    "true",
  );
  await expect(page.getByRole("combobox", { name: "Model" })).toHaveAttribute(
    "aria-required",
    "true",
  );
  await expect(page.getByRole("textbox", { name: "Seed (optional)" })).not.toHaveAttribute(
    "aria-required",
    "true",
  );

  // "?" help: hover, keyboard focus and click all show it; Escape closes it.
  const seedHelp = page.getByRole("button", { name: "Help: Seed" });
  const seedTip = page.getByRole("tooltip").filter({ hasText: "random number" });
  await expect(seedHelp).toHaveAccessibleDescription(/random number.*Example: 424242/);
  await seedHelp.hover();
  await expect(seedTip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(seedTip).toBeHidden();
  await page.getByRole("textbox", { name: "Seed (optional)" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(seedHelp).toBeFocused();
  await expect(seedTip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(seedTip).toBeHidden();
  const paramsHelp = page.getByRole("button", { name: "Help: Parameters" });
  await paramsHelp.click();
  await expect(page.getByRole("tooltip").filter({ hasText: "steps = 30" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip").filter({ hasText: "steps = 30" })).toBeHidden();

  // Model: grouped suggestions on focus, filtered while typing, keyboard to pick, free text kept.
  const model = page.getByRole("combobox", { name: "Model" });
  await model.click();
  const models = page.getByRole("listbox", { name: "Model suggestions" });
  await expect(models).toBeVisible();
  await expect(models.getByRole("group", { name: "Video models" })).toBeVisible();
  await expect(models.getByRole("group", { name: "Image models" })).toBeVisible();
  await model.fill("kling");
  await expect(models.getByRole("option").first()).toContainText("kling");
  await page.keyboard.press("ArrowDown");
  await expect(model).toHaveAttribute("aria-activedescendant", /.+/);
  await page.keyboard.press("Enter");
  await expect(models).toBeHidden();
  await expect(model).toHaveValue(/^kling /);
  await model.fill("my own model v2");
  await expect(models.getByRole("option", { name: "Use “my own model v2”" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(models).toBeHidden();
  await expect(model).toHaveValue("my own model v2");

  // Skills: existing skills with a short description, or a new one.
  const skill = page.getByRole("combobox", { name: "Skills (optional)" });
  await skill.click();
  const skills = page.getByRole("listbox", { name: "Skills" });
  await expect(skills.getByRole("group", { name: "Recent skills" })).toBeVisible();
  const first = skills.getByRole("option").first();
  const name = (await first.locator("span span").first().textContent())!.trim();
  await first.click();
  await expect(page.getByRole("button", { name: `Remove ${name}` })).toBeVisible();
  await skill.fill("zz-brand-new-skill");
  await expect(skills.getByRole("option", { name: /Add “zz-brand-new-skill”/ })).toBeVisible();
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
  await expect(rp.getByText(/Thanks\. A moderator will look at it/)).toBeVisible();
  await reporter.close();

  await signIn(page, USERS.admin);
  await page.goto("/en/admin?view=reports");
  const item = page.getByTestId("admin-item").filter({ hasText: title });
  await expect(item).toBeVisible();
  // A prompt that is fine can stay up: "Keep it" closes the reports instead.
  await expect(item.getByRole("button", { name: "Keep it" })).toBeVisible();
  await item.getByLabel("Note for the audit log").fill("E2E: spam report confirmed");
  await item.getByRole("button", { name: "Hide" }).click();
  // Handled: the report is closed and the ticket leaves the queue.
  await expect(item).toHaveCount(0);

  // Gone from the public feed and the public page.
  await page.context().clearCookies();
  await page.goto(`/en/search?q=${encodeURIComponent(title)}`);
  await expect(feedTickets(page).filter({ hasText: title })).toHaveCount(0);
  const res = await page.request.get(`/en/p/${printed.slug}`);
  expect(res.status()).toBe(404);
});

test("a comment is reported, hidden by the admin, and its writer is told", async ({
  page,
  browser,
}) => {
  const body = `Cheap followers here ${stamp()}`;
  const as = async (handle: string) => {
    const p = await (
      await browser.newContext({ baseURL: test.info().project.use.baseURL })
    ).newPage();
    await signIn(p, handle);
    return p;
  };
  const writer = await as("vanloc");
  await writer.goto(DETAIL);
  await writer.getByLabel("Your comment").fill(body);
  await writer.getByRole("button", { name: "Post comment" }).click();
  const mine = writer.getByRole("listitem").filter({ hasText: body });
  await expect(mine.getByRole("button", { name: /^Delete your comment/ })).toBeVisible();
  await expect(mine.getByRole("button", { name: "Report this comment" })).toHaveCount(0);

  const reader = await as(USERS.creator);
  await reader.goto(DETAIL);
  const theirs = reader.getByRole("listitem").filter({ hasText: body });
  await theirs.getByRole("button", { name: "Report this comment" }).click();
  const dialog = reader.getByRole("dialog");
  await dialog.getByText("Spam or advertising").click();
  await dialog.getByRole("button", { name: "Send report" }).click();
  await expect(dialog.getByText(/Thanks\. A moderator will look at it/)).toBeVisible();

  await signIn(page, USERS.admin);
  await page.goto("/en/admin");
  await page.getByRole("link", { name: /comments? reported$/ }).click();
  const item = page.getByTestId("admin-comment").filter({ hasText: body });
  await expect(item).toContainText("Spam or advertising");
  await expect(item.getByRole("button", { name: "Keep it" })).toBeVisible();
  await item.getByLabel("Note for the audit log").fill("E2E: sells followers");
  await item.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(item).toHaveCount(0);
  await page.goto("/en/admin?view=comments&queue=hidden");
  await expect(item.getByRole("button", { name: "Restore" })).toBeVisible();

  await reader.reload();
  await expect(reader.getByRole("heading", { name: "Comments" })).toBeVisible();
  await expect(reader.getByText(body)).toHaveCount(0);
  await writer.goto("/en/notifications");
  await expect(writer.getByText(`Your comment “${body}” on`)).toBeVisible();
  await writer.context().close();
  await reader.context().close();
});

test("admin sees the overview first, and the audit log names who did what", async ({ page }) => {
  await signIn(page, USERS.admin);
  await page.goto("/en/admin");
  await expect(page.getByRole("heading", { name: "Prompts by kind" })).toBeVisible();
  await expect(page.getByRole("row", { name: /^Image/ })).toBeVisible();
  await page.getByRole("link", { name: "Audit log" }).click();
  const row = page.getByRole("row").filter({ hasText: "E2E: spam report confirmed" }).first();
  await expect(row).toContainText("@admin");
});

test("T-AU-04 sign out returns to the feed as a visitor", async ({ page }) => {
  await signIn(page, USERS.creator);
  await page.goto("/en/u/minhthu");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("header .tem, header [data-credit]")).toHaveCount(0);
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
  await page.getByRole("textbox", { name: "Title", exact: true }).fill(title);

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
  await page.goto(`/en/search?q=${encodeURIComponent(title)}`);
  await expect(feedTickets(page).filter({ hasText: title })).toHaveCount(0);

  // Same browser: reload restores the form.
  await signIn(page, USERS.poster);
  await page.goto("/en/post");
  await expect(page.getByText("We restored your unsaved draft.")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue(title);

  // Fresh browser (no localStorage): resuming from the server draft shows the same data.
  const other = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const op = await other.newPage();
  await signIn(op, USERS.poster);
  await op.goto(`/en/post?draft=${saved!.slug}`);
  await op.getByRole("button", { name: "Next", exact: true }).click();
  await expect(op.getByRole("textbox", { name: "Title", exact: true })).toHaveValue(title);
  await other.close();
});

test("T-AU-03 delete account needs the exact handle, then the account is gone", async ({
  page,
}) => {
  // moinhat is the seed's disposable "new user"; no other test depends on it.
  const handle = "moinhat";
  await signIn(page, handle);
  const body = `Goodbye from ${handle} ${stamp()}`;
  await page.goto(DETAIL);
  await page.getByLabel("Your comment").fill(body);
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: body })).toBeVisible();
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
  await expect(page.locator("header .tem, header [data-credit]")).toHaveCount(0);
  // Session is cleared and the profile is gone.
  const me = await page.request.get("/api/me");
  expect(((await me.json()) as { viewer: unknown }).viewer).toBeNull();
  expect((await page.request.get(`/en/u/${handle}`)).status()).toBe(404);
  const again = await page.request.post("/api/dev/sign-in", { data: { handle } });
  expect(again.status()).toBe(404);
  // What the account wrote under other people's prompts is gone too.
  await page.goto(DETAIL);
  await expect(page.getByRole("heading", { name: "Comments" })).toBeVisible();
  await expect(page.getByText(body)).toHaveCount(0);
});

test("T-TR-01 try a prompt in the chat window: open, start for 1 Credit, send with a picture", async ({
  page,
}) => {
  await signIn(page, USERS.poster);
  await page.goto(DETAIL);
  await page.getByRole("button", { name: "Try it", exact: true }).click();
  const chat = page.getByRole("dialog", { name: /Hội An lantern/ });
  await expect(chat).toBeVisible();
  await chat.getByRole("button", { name: /^(Start|Open a new chat) · 1 Credit$/ }).click();

  const box = chat.getByLabel("Message");
  await expect(box).not.toHaveValue(""); // the author's prompt is ready to send
  await chat.locator('input[type="file"]').setInputFiles({
    name: "me.png",
    mimeType: "image/png",
    buffer: makePng([], 32, 24),
  });
  await expect(chat.getByRole("button", { name: "Remove me.png" })).toBeVisible();
  await chat.getByRole("button", { name: "Send" }).click();

  await expect(chat.getByText(/Mock reply to:/)).toBeVisible();
  await expect(chat.getByRole("img", { name: /lantern/i }).last()).toBeVisible();
  await expect(chat.getByText("9 messages left").first()).toBeVisible();

  // Closing and reopening continues the same chat, without a new charge.
  await chat.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Try it", exact: true }).click();
  await expect(chat.getByText(/Mock reply to:/)).toBeVisible();
  await expect(chat.getByRole("button", { name: /Start · 1 Credit/ })).toHaveCount(0);
});
