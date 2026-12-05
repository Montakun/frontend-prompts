import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { env } from "@/lib/env";
import type { FeedPage, FeedQuery, TicketResponse, Viewer } from "./api-types";

/**
 * Server-side client for the Montaku backend. Server Components call it over HTTP and
 * forward the visitor's cookies, so the backend sees the same Supabase session (RLS).
 * The browser reaches the backend through the /api rewrite in next.config.ts.
 */
async function get<T>(path: string, { anonymous = false } = {}): Promise<T | null> {
  const cookie = anonymous ? "" : (await cookies()).toString();
  const res = await fetch(`${env().BACKEND_URL}/api${path}`, {
    headers: cookie ? { cookie } : {},
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Backend GET ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

function feedPath(q: FeedQuery) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== "") sp.set(k, String(v));
  return `/prompts?${sp}`;
}

export const getViewer = cache(
  async (): Promise<Viewer | null> => (await get<{ viewer: Viewer | null }>("/me"))?.viewer ?? null,
);

const ticket = cache((slug: string) => get<TicketResponse>(`/prompts/${encodeURIComponent(slug)}`));

export const backend = {
  feed: async (q: FeedQuery, opts?: { anonymous?: boolean }) =>
    (await get<FeedPage>(feedPath(q), opts)) ?? { items: [], nextCursor: null },
  ticket,
  latestSerial: cache(
    async () => (await get<{ serial: number }>("/prompts/latest-serial"))?.serial ?? 0,
  ),
};
