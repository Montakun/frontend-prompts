import { expect, test } from "@playwright/test";
import { feedTickets, signIn, USERS } from "./helpers";

/** AT54: what people see when there is nothing to show, or no network (MON-169). */

// Has no prompts in the seed, and shares none in another test.
const NEW_HERE = USERS.admin;

test("an empty profile says which number the first prompt will get", async ({ page, request }) => {
  const { items } = (await (await request.get(`/api/users/${NEW_HERE}/prompts`)).json()) as {
    items: unknown[];
  };
  expect(items, `${NEW_HERE} has no prompts in the seed`).toHaveLength(0);

  await page.goto(`/en/u/${NEW_HERE}`);
  await expect(page.getByText(/hasn't shared a prompt yet\./)).toBeVisible();
  await expect(page.getByText(/Your first one will be/)).toHaveCount(0);

  await signIn(page, NEW_HERE);
  await page.goto(`/en/u/${NEW_HERE}`);
  await expect(page.getByText("You haven't shared a prompt yet.")).toBeVisible();
  await expect(page.getByText(/^Your first one will be prompt #\d+\.$/)).toBeVisible();
  await page.goto(`/vi/u/${NEW_HERE}`);
  await expect(page.getByText(/^Prompt đầu tiên của bạn sẽ mang số #\d+\.$/)).toBeVisible();
  await page.locator("main").getByRole("link", { name: "Chia sẻ prompt" }).click();
  await expect(page).toHaveURL(/\/vi\/post$/);

  await page.goto(`/en/u/${NEW_HERE}?tab=saved`);
  await expect(page.getByText(/^Nothing saved yet\./)).toBeVisible();
});

test("without a network the feed keeps what it has and loads on after Try again", async ({
  page,
}) => {
  const more = /\/api\/prompts\?.*cursor=/;
  await page.route(more, (route) => route.abort("internetdisconnected"));
  await page.goto("/en?tab=new");
  const cards = feedTickets(page);
  const before = await cards.count();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(
    page.getByText("We couldn't load the prompts. Check your connection."),
  ).toBeVisible();
  expect(await cards.count()).toBe(before);

  await page.unroute(more);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.poll(() => cards.count()).toBeGreaterThan(before);
  await expect(page.getByText("We couldn't load the prompts.")).toHaveCount(0);
});
