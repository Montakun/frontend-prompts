import { expect, type Page } from "@playwright/test";

/** Seed handles from the backend (ADR 0003 §4). */
export const USERS = { creator: "minhthu", poster: "quanghuy", admin: "admin" } as const;

/** Signs in through the backend's dev sign-in (AUTH_MODE=dev) and keeps the cookie in the page. */
export async function signIn(page: Page, handle: string) {
  const res = await page.request.post("/api/dev/sign-in", { data: { handle } });
  expect(res.ok(), `dev sign-in as ${handle}`).toBeTruthy();
}

export const feedTickets = (page: Page) => page.locator(".feed article");

/** Opens the first ticket of the feed as a modal (client navigation). */
export async function openFirstTicket(page: Page) {
  await feedTickets(page).first().getByRole("link").first().click();
  await expect(page).toHaveURL(/\/p\//);
}

/** Prints a ticket through the API (upload a PNG, then POST /prompts publish) and returns it. */
export async function printTicket(page: Page, png: Buffer, title: string) {
  const ticket = await page.request.post("/api/uploads", {
    data: { fileName: "e2e.png", mime: "image/png", size: png.length, purpose: "prompt-media" },
  });
  expect(ticket.ok(), "upload ticket").toBeTruthy();
  const { key, uploadUrl } = (await ticket.json()) as { key: string; uploadUrl: string };
  const put = await page.request.put(uploadUrl, {
    data: png,
    headers: { "content-type": "image/png" },
  });
  expect(put.ok(), "upload PUT").toBeTruthy();
  const res = await page.request.post("/api/prompts", {
    data: {
      kind: "image",
      title,
      promptText: `${title}, soft morning light, 35mm film`,
      lang: "en",
      model: "sdxl",
      license: "cc-by-4.0",
      media: [{ key, kind: "image", mime: "image/png", size: png.length, width: 64, height: 48 }],
      publish: true,
    },
  });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()) as { id: string; slug: string; serial: number; status: string };
}
