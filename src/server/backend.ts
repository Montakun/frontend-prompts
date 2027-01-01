import "server-only";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { cache } from "react";
import { fetchBackend } from "@/lib/backend-pool";
import { edgeHeaders, visitorIp } from "@/lib/edge";
import { queryString } from "@/lib/query";
import type {
  Addresses,
  AdminArticle,
  AdminComment,
  AdminOverview,
  AdminQueueItem,
  AdminQueueType,
  Article,
  ArticleDetail,
  ArticleQueue,
  AuditRow,
  Card,
  CommentQueue,
  Detail,
  FeedPage,
  FeedbackItem,
  FeedbackStatus,
  FeedQuery,
  Health,
  LeaderboardRow,
  ModelCount,
  Notification,
  Page,
  Profile,
  PromptStatus,
  Skill,
  SkillPage,
  Viewer,
  WaitingArticle,
  Wallet,
} from "./api-types";

/** A non-2xx answer other than 404 (404 becomes `null`). */
export class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
  ) {
    super(`Backend GET ${path} answered ${status}`);
  }
}

/**
 * Server-side client for the Montakun backend. Server Components call it over HTTP and
 * forward the visitor's cookies, so the backend sees the same session.
 * The browser reaches the backend through the /api rewrite in src/proxy.ts.
 */
async function get<T>(
  path: string,
  { anonymous = false, revalidate }: { anonymous?: boolean; revalidate?: number } = {},
): Promise<T | null> {
  // Shared data (same answer for every visitor) is sent without cookies and kept in Next's data
  // cache for `revalidate` seconds, so most page views skip that round trip to the backend.
  const shared = revalidate !== undefined;
  const personal = !anonymous && !shared;
  const cookie = personal ? (await cookies()).toString() : "";
  const edge = edgeHeaders(personal ? visitorIp(await headers()) : null);
  const res = await fetchBackend(
    `/api${path}`,
    {
      headers: { ...edge, ...(cookie ? { cookie } : {}) },
      ...(shared ? { next: { revalidate } } : { cache: "no-store" as const }),
    },
    (work) => after(work),
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new BackendError(res.status, path);
  return (await res.json()) as T;
}

/** Like `get`, but 401/403 also become `null` (owner-only or admin-only pages). */
async function getPrivate<T>(path: string): Promise<T | null> {
  try {
    return await get<T>(path);
  } catch (e) {
    if (e instanceof BackendError && (e.status === 401 || e.status === 403)) return null;
    throw e;
  }
}

const empty = <T>(): Page<T> => ({ items: [], nextCursor: null });
const enc = encodeURIComponent;

export const getViewer = cache(async (): Promise<Viewer | null> => {
  try {
    return (await get<{ viewer: Viewer | null }>("/me"))?.viewer ?? null;
  } catch {
    // The header must render even when the backend is down; pages show their own errors.
    return null;
  }
});

export const getHealth = cache(async (): Promise<Health | null> => {
  try {
    return await get<Health>("/health", { revalidate: 300 });
  } catch {
    return null;
  }
});

export const backend = {
  feed: async (q: FeedQuery, opts?: { anonymous?: boolean }) =>
    (await get<FeedPage>(`/prompts${queryString(q)}`, opts)) ?? empty<Card>(),
  /** A backend without /sitemap answers 404: then the newest of each, as far as the lists go. */
  addresses: async (): Promise<Addresses> => {
    const all = await get<Addresses>("/sitemap", { revalidate: 3600 });
    if (all) return all;
    const [prompts, articles] = await Promise.all([
      backend.feed({ limit: 60 }, { anonymous: true }),
      backend.articles({ limit: 60 }, { anonymous: true }).catch(() => empty<Article>()),
    ]);
    const address = (x: { slug: string; publishedAt: string }) => ({
      slug: x.slug,
      at: x.publishedAt,
    });
    return {
      prompts: prompts.items.map(address),
      skills: [],
      articles: articles.items.map(address),
    };
  },
  ticket: cache((slug: string) => get<Detail>(`/prompts/${enc(slug)}`)),
  latestSerial: cache(async () => {
    try {
      return (await get<{ serial: number }>("/prompts/latest-serial"))?.serial ?? 0;
    } catch {
      return 0;
    }
  }),
  models: cache(async () => {
    try {
      return (
        (await get<{ items: ModelCount[] }>("/prompts/models", { revalidate: 300 }))?.items ?? []
      );
    } catch {
      return [];
    }
  }),
  myPrompts: (status: "draft" | "published" | "pending_review", cursor?: string) =>
    getPrivate<Page<Card & { status: PromptStatus }>>(
      `/me/prompts${queryString({ status, cursor })}`,
    ),
  skills: async (q: { q?: string; type?: string; sort?: string; cursor?: string }) =>
    (await get<Page<Skill>>(`/skills${queryString(q)}`)) ?? empty<Skill>(),
  skill: cache((slug: string) => get<SkillPage>(`/skills/${enc(slug)}`)),
  user: cache((handle: string) => get<Profile>(`/users/${enc(handle)}`)),
  userPrompts: (handle: string, tab: "prompts" | "saved", cursor?: string) =>
    getPrivate<Page<Card>>(`/users/${enc(handle)}/prompts${queryString({ tab, cursor })}`),
  userSkills: (handle: string, cursor?: string) =>
    getPrivate<Page<Skill>>(
      `/users/${enc(handle)}/prompts${queryString({ tab: "skills", cursor })}`,
    ),
  articles: async (
    q: { author?: string; tag?: string; locale?: string; cursor?: string; limit?: number },
    opts?: { anonymous?: boolean },
  ) => (await get<Page<Article>>(`/articles${queryString(q)}`, opts)) ?? empty<Article>(),
  /** In `locale` when the post has that version; without it, as it was written. */
  article: cache((slug: string, locale?: string) =>
    get<ArticleDetail>(`/articles/${enc(slug)}${queryString({ locale })}`),
  ),
  /** The viewer's own blog posts that are not public. */
  waitingArticles: () => getPrivate<{ items: WaitingArticle[] }>("/articles/waiting"),
  leaderboard: async (period: "week" | "month") =>
    (await get<{ items: LeaderboardRow[] }>(`/leaderboard${queryString({ period })}`))?.items ?? [],
  notifications: (cursor?: string) =>
    getPrivate<Page<Notification>>(`/notifications${queryString({ cursor })}`),
  wallet: (cursor?: string) => getPrivate<Wallet>(`/credit/wallet${queryString({ cursor })}`),
  adminOverview: () => getPrivate<AdminOverview>("/admin/overview"),
  adminQueue: (type: AdminQueueType, cursor?: string) =>
    getPrivate<Page<AdminQueueItem>>(`/admin/queue${queryString({ type, cursor })}`),
  adminAudit: (cursor?: string) =>
    getPrivate<Page<AuditRow>>(`/admin/audit${queryString({ format: "json", cursor })}`),
  adminFeedback: (status: FeedbackStatus, cursor?: string) =>
    getPrivate<Page<FeedbackItem>>(`/admin/feedback${queryString({ status, cursor })}`),
  adminArticles: (queue: ArticleQueue, cursor?: string) =>
    getPrivate<Page<AdminArticle>>(`/admin/articles${queryString({ queue, cursor })}`),
  adminComments: (queue: CommentQueue, cursor?: string) =>
    getPrivate<Page<AdminComment>>(`/admin/comments${queryString({ queue, cursor })}`),
  adminSettings: () => getPrivate<Record<string, unknown>>("/admin/settings"),
};
