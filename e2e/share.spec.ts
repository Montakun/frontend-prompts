import { expect, test } from "@playwright/test";
import { signIn, USERS } from "./helpers";

test.skip(({ isMobile }) => isMobile, "mutating journeys run on the desktop project only");

const stamp = () => Date.now().toString(36);

test("a SKILL.md fills in the form and lands in the skill list", async ({ page }) => {
  await signIn(page, USERS.poster);
  const name = `release-notes-${stamp()}`;
  await page.goto("/en/post");
  await page.getByRole("navigation", { name: "What to share" }).getByText("Skill").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Share a skill");
  await page.getByRole("button", { name: "Share skill" }).click();
  await expect(page.getByText("Give it a name of at least 2 characters.")).toBeVisible();

  await page.getByTestId("share-file").setInputFiles({
    name: "SKILL.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(
      `---\nname: ${name}\ndescription: Turns merged pull requests into release notes.\n---\n\n# Steps\n\n1. List the merged pull requests.\n2. Group them by feature and write one line each.\n`,
    ),
  });
  await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue(name);
  await expect(page.getByRole("textbox", { name: "What it does" })).toHaveValue(/release notes/);
  await page.getByRole("combobox", { name: "Made for" }).fill("claude code");
  await page.getByRole("button", { name: "Share skill" }).click();

  await expect(page).toHaveURL(/\/en\/p\/release-notes/, { timeout: 30_000 });
  await page.getByRole("link", { name, exact: true }).first().click();
  await expect(page).toHaveURL(/\/en\/skills\/release-notes/);
  await page.goto("/en/skills");
  await expect(page.getByRole("link", { name })).toBeVisible();
});

test("a workflow keeps its file, and a file with a secret key is refused", async ({ page }) => {
  await signIn(page, USERS.poster);
  const name = `Morning sales report ${stamp()}`;
  await page.goto("/en/post/workflow");
  const file = (extra: object) => ({
    name: "report.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ nodes: [], connections: {}, ...extra })),
  });
  await page.getByTestId("share-file").setInputFiles(file({ key: `sk-${"a1B2".repeat(8)}` }));
  await expect(page.getByRole("combobox", { name: "Runs in" })).toHaveValue("n8n");
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("textbox", { name: "What it does" }).fill("Emails yesterday's sales at 8.");
  await page
    .getByRole("textbox", { name: "How it works" })
    .fill("1. Schedule at 8.\n2. Read yesterday's orders.\n3. Claude writes the summary email.");
  await page.getByRole("button", { name: "Share workflow" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("password or API key");

  await page.getByRole("button", { name: "Remove report.json" }).click();
  await page.getByTestId("share-file").setInputFiles(file({}));
  await expect(page.getByRole("button", { name: "Remove report.json" })).toBeVisible();
  await page.getByRole("button", { name: "Share workflow" }).click();
  await expect(page).toHaveURL(/\/en\/p\/morning-sales/, { timeout: 30_000 });
  await page.getByRole("link", { name, exact: true }).first().click();
  await expect(page.getByRole("link", { name: "Download file" })).toBeVisible();
});

test("a team post follows the site's language", async ({ page }) => {
  const en = "Install an agent in Claude Code in five minutes";
  const vi = "Cài một agent vào Claude Code trong năm phút";
  await page.goto("/en/blog");
  await expect(page.getByRole("link", { name: vi })).toHaveCount(0);
  await page.getByRole("link", { name: en }).click();
  await expect(page.locator("article").getByRole("heading", { level: 1 })).toHaveText(en);
  await page.getByRole("link", { name: "Tiếng Việt" }).first().click();
  await expect(page.locator("article").getByRole("heading", { level: 1 })).toHaveText(vi);
  await page.goto("/vi/blog");
  await expect(page.getByRole("link", { name: vi })).toBeVisible();
});

test("a blog post is written, read, reported, reviewed and deleted", async ({ page, browser }) => {
  const title = `Three weeks with an AI reviewer ${stamp()}`;
  await signIn(page, USERS.poster);
  await page.goto("/en/blog");
  await page.getByRole("link", { name: "Write a post" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill(title);
  const body = page.getByRole("textbox", { name: "Your post" });
  await body.fill(
    "## What I kept\n\nIt read **40 pull requests** and caught 6 real bugs.\n\n<script>alert(1)</script>\n\n[My notes](https://example.com/notes) and [a trap](javascript:alert(1)).",
  );
  await page.getByRole("textbox", { name: "Tags" }).fill("code review,");
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("heading", { name: "What I kept" })).toBeVisible();

  // The text survives a reload.
  await page.waitForTimeout(700);
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue(title);
  await page.getByRole("button", { name: "Publish" }).click();

  await expect(page).toHaveURL(/\/en\/blog\/three-weeks/, { timeout: 30_000 });
  const url = page.url();
  const post = page.locator("article");
  await expect(post.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(post.getByRole("link", { name: "My notes" })).toHaveAttribute("rel", /nofollow/);
  await expect(post.getByRole("link", { name: "a trap" })).toHaveCount(0);
  await expect(post.locator("script")).toHaveCount(0);

  const reader = await (await browser.newContext()).newPage();
  await signIn(reader, USERS.creator);
  await reader.goto("/en/blog?tag=code-review");
  await reader.getByRole("link", { name: title }).click();
  await reader.getByRole("button", { name: "Report this post" }).click();
  await reader.getByRole("radio", { name: "Spam or advertising" }).check();
  await reader.getByRole("button", { name: "Send report" }).click();
  await expect(reader.getByText("Thanks. A moderator will look")).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await signIn(admin, USERS.admin);
  await admin.goto("/en/admin?view=articles&queue=reported");
  const item = admin.getByTestId("admin-article").filter({ hasText: title });
  await expect(item).toContainText("Spam or advertising");
  await item.getByRole("textbox", { name: "Note for the audit log" }).fill("fine");
  await item.getByRole("button", { name: "Keep it" }).click();
  await expect(item).toHaveCount(0);

  await reader.goto("/en/notifications");
  await expect(
    reader.getByText("A moderator reviewed a blog post you reported").first(),
  ).toBeVisible();

  // It has one language, so the Vietnamese site shows it and says which.
  await reader.goto(url.replace("/en/", "/vi/"));
  await expect(reader.locator("article")).toContainText("Viết bằng tiếng Anh");

  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Edit your post");
  await page.getByRole("textbox", { name: "Title" }).fill(`${title}, updated`);
  await page.getByRole("button", { name: "Save and publish" }).click();
  await expect(post.getByRole("heading", { level: 1 })).toHaveText(`${title}, updated`);

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/u\/quanghuy\?tab=blog/);
  expect((await page.request.get(url)).status()).toBe(404);
});

test("a guest is asked to sign in before sharing", async ({ page }) => {
  await page.goto("/en/post/blog");
  await expect(page.getByRole("link", { name: "Sign in to write" })).toBeVisible();
  await page.goto("/en/post/workflow");
  await expect(page.getByRole("link", { name: "Sign in to share" })).toBeVisible();
});

test("a file chosen before the page is ready is still read", async ({ page }) => {
  await signIn(page, USERS.poster);
  // Hold the scripts back: the form is on screen, but React is not running yet.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/en/post/workflow", { waitUntil: "commit" });
  await page.getByTestId("share-file").setInputFiles({
    name: "early.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ nodes: [], connections: {} })),
  });
  release();
  await expect(page.getByRole("combobox", { name: "Runs in" })).toHaveValue("n8n", {
    timeout: 15_000,
  });
  await expect(page.getByText("early.json", { exact: true })).toBeVisible();
});
