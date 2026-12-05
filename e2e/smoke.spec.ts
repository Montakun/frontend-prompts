import { expect, test } from "@playwright/test";

test("root goes to English, never guesses by browser language", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every prompt");
});

test("switches to Vietnamese on the same page", async ({ page, isMobile }) => {
  await page.goto("/en");
  if (isMobile) await page.goto("/en/me");
  await page.getByRole("link", { name: "Tiếng Việt" }).first().click();
  await expect(page).toHaveURL(/\/vi/);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
});

test("filters by kind and opens a ticket", async ({ page }) => {
  await page.goto("/en?kind=agent");
  const tickets = page.locator(".feed article");
  await expect(tickets.first()).toBeVisible();
  for (const kind of await tickets.evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-kind")),
  ))
    expect(kind).toBe("agent");
  await tickets.first().getByRole("link").click();
  await expect(page).toHaveURL(/\/en\/p\//);
  await expect(page.locator('.print-box[data-label="PROMPT PRINT"]')).toBeVisible();
});

test("copy stamps COPIED and shows the translation on demand", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "clipboard permission is Chromium-only");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en?q=ph%E1%BB%9F");
  await page.locator(".feed article").first().getByRole("link").click();
  await page.getByRole("button", { name: /Show English translation/ }).click();
  await expect(page.getByText("Machine translation.")).toBeVisible();
  await page.getByRole("button", { name: "Copy translation" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Prompt copied" })).toBeAttached();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("phở");
});

test("search with no match prints the empty line", async ({ page }) => {
  await page.goto("/vi?q=zzzz");
  await expect(page.getByText("Không có phiếu nào khớp “zzzz”")).toBeVisible();
});

test("anonymous visitors never see Credit", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".tem")).toHaveCount(0);
});
