// Shapes returned by the Montakun backend. Mirrors docs/requirements/api-contract.md (v1, 05/12/2026).
// Keep in step with the backend when its API changes. Credit numbers appear only in Viewer,
// Wallet and `creditEarned` on a ticket the viewer owns (NFR-UI-08).
import type { PromptKind, PromptLang, PromptLicense, PromptStatus } from "@montakun/core";

export type { PromptKind, PromptLang, PromptLicense, PromptStatus };

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ApiErrorBody {
  error: {
    code:
      | "BAD_REQUEST"
      | "UNAUTHENTICATED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "RATE_LIMITED"
      | "PAYLOAD_TOO_LARGE"
      | "INTERNAL";
    message: string;
    details?: unknown;
  };
}

export interface Media {
  id: string;
  kind: "image" | "video" | "screenshot";
  src: string;
  poster?: string;
  /** Smaller copies of the picture (of a video: of its poster), narrowest first. */
  resized?: { width: number; src: string }[];
  width: number;
  height: number;
  durationS?: number;
  blurhash?: string;
}

export interface Author {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl?: string;
}

/** What a feed ticket needs. Never carries Credit numbers (NFR-UI-08). */
/** What a prompt or skill is for: one plain line per language, when known. */
export type Purpose = Partial<Record<PromptLang, string>>;

/** What it takes to use it: a chat app is enough, a tool of its own, or an API key. */
export const NEEDS = ["chat", "tool", "key"] as const;
export type Needs = (typeof NEEDS)[number];

export interface Card {
  id: string;
  serial: number;
  slug: string;
  kind: PromptKind;
  title: string;
  titleTranslations: Partial<Record<PromptLang, string>>;
  purpose?: Purpose;
  needs?: Needs;
  lang: PromptLang;
  model: string;
  spec: { aspect?: string; seconds?: number; label?: string };
  author: Author;
  likeCount: number;
  likedByViewer: boolean;
  savedByViewer: boolean;
  commentCount: number;
  /** Wide tickets take 6 of 12 columns on the feed. */
  wide: boolean;
  /** First result. Text-only app / agent prompts have none: src is "" and `excerpt` is set. */
  media: Media;
  /** Start of the prompt (first 320 chars), only on cards without media. */
  excerpt?: string;
  /** Every result, cover first (max 6), only when there is more than one. Hover carousel. */
  gallery?: Media[];
  publishedAt: string;
}

export type SkillType = "comfyui_workflow" | "skill_md" | "lora" | "tool" | "other";
export const SKILL_TYPES: readonly SkillType[] = [
  "comfyui_workflow",
  "skill_md",
  "lora",
  "tool",
  "other",
];

export interface SkillChip {
  id: string;
  slug: string;
  name: string;
  type: SkillType;
}

export type TrialVerdict = "works" | "outdated";

/** Real runs of a prompt. `lastTried` is absent when no run was recorded. */
export interface TrialSummary {
  /** member: somebody ran it with their own tool; site: Montakun's model ran it here. */
  lastTried?: { at: string; model: string; source: "member" | "site"; verdict?: TrialVerdict };
  works: number;
  outdated: number;
  /** The viewer's own report. */
  mine?: { verdict: TrialVerdict; model: string; at: string };
}

export interface Detail extends Card {
  promptText: string;
  negativePrompt?: string;
  translation?: { lang: PromptLang; text: string };
  /** None yet, but POST /prompts/:id/translation can make one (absent on a backend without it). */
  canTranslate?: boolean;
  params: Record<string, string | number>;
  seed?: number;
  copyCount: number;
  remixCount: number;
  license: PromptLicense;
  status: PromptStatus;
  mediaAll: Media[];
  skills: SkillChip[];
  tags: string[];
  remixOf?: Card;
  remixChain: Card[];
  related: Card[];
  /** Owner only. */
  creditEarned?: number;
  /** Absent on a backend older than this feature. */
  trials?: TrialSummary;
}

/** The signed-in person. Credit fields exist only here, for owner-only UI. */
export interface Viewer {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl?: string;
  role: "user" | "admin";
  locale: PromptLang;
  /** tryRunCost: Credit one try-run takes (runs left = floor(available / tryRunCost)). */
  credit: { available: number; pending: number; tryRunCost?: number };
  /** Asked to be told when Montakun Video opens (absent on a backend without it). */
  videoNews?: boolean;
  unreadNotifications: number;
}

export interface Profile {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl?: string;
  coverUrl?: string;
  bio?: string;
  links: { label: string; url: string }[];
  badges: string[];
  trustScore: number;
  followers: number;
  following: number;
  validLikes: number;
  promptCount: number;
  followedByViewer: boolean;
  joinedAt: string;
}

/** `mix`: shuffled, liked prompts first more often, kinds alternating (home page). */
export type FeedTab = "mix" | "new" | "top-week" | "following";

export interface FeedQuery {
  tab?: FeedTab;
  kind?: PromptKind;
  model?: string[];
  lang?: PromptLang;
  q?: string;
  cursor?: string;
  limit?: number;
}

export type FeedPage = Page<Card>;

export interface ModelCount {
  model: string;
  count: number;
}

export interface Comment {
  id: string;
  author: Author;
  body: string;
  createdAt: string;
  mine: boolean;
}

export type ReportReason = "spam" | "nsfw" | "deepfake" | "copyright" | "jailbreak" | "other";
export const REPORT_REASONS: readonly ReportReason[] = [
  "spam",
  "nsfw",
  "deepfake",
  "copyright",
  "jailbreak",
  "other",
];

export interface UploadedMedia {
  key: string;
  kind: "image" | "video" | "screenshot";
  mime: string;
  size: number;
  width: number;
  height: number;
  durationS?: number;
}

export type UploadPurpose = "prompt-media" | "avatar" | "cover" | "skill-file";

export interface UploadTicket {
  key: string;
  uploadUrl: string;
  method: "PUT";
  headers: Record<string, string>;
  publicUrl: string;
  expiresIn: number;
}

export interface NewSkill {
  name: string;
  type: SkillType;
  description: string;
  url?: string;
  /** Key of a .json or .md file uploaded with purpose "skill-file". */
  fileKey?: string;
}

export interface CreatePromptBody {
  kind: PromptKind;
  title: string;
  promptText: string;
  negativePrompt?: string;
  /** In the language of the prompt. "" leaves it to the publish check. */
  purpose?: string;
  /** null leaves it to the site. */
  needs?: Needs | null;
  lang: PromptLang;
  model: string;
  params?: Record<string, string | number>;
  seed?: number;
  license?: PromptLicense;
  skillIds?: string[];
  newSkill?: NewSkill;
  tags?: string[];
  media: UploadedMedia[];
  remixOf?: string;
  publish: boolean;
  turnstileToken?: string;
}

export interface CreatePromptResult {
  id: string;
  slug: string;
  serial: number;
  status: PromptStatus;
}

export interface Skill {
  id: string;
  slug: string;
  name: string;
  type: SkillType;
  description: string;
  purpose?: Purpose;
  needs?: Needs;
  promptCount: number;
  /** Null once the account of the person who shared it is deleted. */
  createdBy: Author | null;
  url?: string;
  fileUrl?: string;
  /** Who made the skill: the GitHub owner for crawled skills, else whoever shared it. */
  author?: SkillAuthor;
  /** Where it lives, when it comes from a repository. */
  source?: SkillSource;
}

export interface SkillAuthor {
  name: string;
  url?: string;
  handle?: string;
  avatarUrl?: string;
}

export interface SkillSource {
  host: string;
  repo?: string;
  url: string;
  stars?: number;
  license?: string;
}

export const SKILL_SORTS = ["new", "popular", "stars"] as const;
export type SkillSort = (typeof SKILL_SORTS)[number];

export interface SkillPage {
  skill: Skill;
  prompts: Page<Card>;
}

export interface LeaderboardRow {
  rank: number;
  author: Author;
  validLikes: number;
  prompts: number;
}

export type NotificationType =
  "like_milestone" | "comment" | "follow" | "credit_available" | "report_result" | "moderation";

export interface Notification {
  id: string;
  type: NotificationType;
  actor?: Author;
  prompt?: { slug: string; title: string };
  data: Record<string, unknown>;
  readAt?: string;
  createdAt: string;
}

export interface WalletEntry {
  id: string;
  createdAt: string;
  type: "reward" | "purchase" | "spend" | "clawback" | "expire" | "grant" | "refund";
  amount: number;
  status: "pending" | "available" | "revoked";
  availableAt?: string;
  reason: string;
  prompt?: { slug: string; title: string };
}

export interface Wallet {
  available: number;
  pending: number;
  month: { earned: number; cap: number };
  nextMilestones: {
    promptId: string;
    slug: string;
    title: string;
    validLikes: number;
    next: { validLikes: number; credit: number } | null;
  }[];
  entries: Page<WalletEntry>;
}

export type AdminQueueType = "reports" | "flagged" | "milestone";

export interface AdminQueueItem {
  prompt: Card & { status: PromptStatus };
  reports: { reason: ReportReason; note?: string; reporter: Author; createdAt: string }[];
  validLikes: number;
}

export interface AuditRow {
  id: string;
  createdAt: string;
  action: string;
  /** Why, as typed by the admin. */
  reason?: string;
  /** Handle, or "system". */
  actor?: string;
  targetType?: string;
  targetId?: string;
  [k: string]: unknown;
}

/** Feedback about the site (POST /feedback, GET /admin/feedback). */
export type FeedbackKind = "bug" | "idea" | "other";
export const FEEDBACK_KINDS: readonly FeedbackKind[] = ["bug", "idea", "other"];
/** flagged: set aside by the language check, not e-mailed. */
export type FeedbackStatus = "new" | "done" | "flagged";
export const FEEDBACK_STATUSES: readonly FeedbackStatus[] = ["new", "done", "flagged"];
/** Length of a message in characters, as the backend checks it. */
export const FEEDBACK_LIMITS = { min: 10, max: 2000 };

export interface FeedbackItem {
  id: string;
  kind: FeedbackKind;
  message: string;
  page: string | null;
  status: FeedbackStatus;
  createdAt: string;
  author: Author;
}

/** What the system model said about a prompt or a blog post. */
export interface ContentCheck {
  verdict: "valid" | "invalid" | "error";
  reasons: string[];
  summary: string;
}

/** A blog post in a list (GET /api/articles). */
export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** Language of this text: the reader's when the post has it, else the one it was written in. */
  lang: PromptLang;
  tags: string[];
  author: Author;
  status: PromptStatus;
  readMinutes: number;
  publishedAt: string;
}

/** GET /api/articles/:slug. `check` is there only for the author and the admins. */
export interface ArticleDetail extends Article {
  /** Markdown. */
  body: string;
  updatedAt: string;
  check?: ContentCheck | null;
}

export type WaitingArticle = Article & { check: ContentCheck | null };

/** Answer to POST and PATCH /api/articles: published, or held with the reasons. */
export interface ArticleResult {
  id: string;
  slug: string;
  status: PromptStatus;
  check: ContentCheck | null;
}

/** As the backend checks them. */
export const ARTICLE_LIMITS = {
  titleMin: 5,
  titleMax: 150,
  bodyMin: 100,
  bodyMax: 20_000,
  tagsMax: 5,
};

export const COMMENT_QUEUES = ["reported", "hidden"] as const;
export type CommentQueue = (typeof COMMENT_QUEUES)[number];

/** GET /api/admin/comments */
export interface AdminComment {
  id: string;
  body: string;
  status: "published" | "hidden";
  createdAt: string;
  author: Author;
  prompt: { slug: string; title: string };
  reports: AdminQueueItem["reports"];
}

export const ARTICLE_QUEUES = ["pending", "reported", "hidden"] as const;
export type ArticleQueue = (typeof ARTICLE_QUEUES)[number];

export type AdminArticle = WaitingArticle & {
  flags: string[];
  reports: AdminQueueItem["reports"];
};

/** GET /api/sitemap: address and date of every public page, newest first. */
export type Addresses = Record<
  "prompts" | "skills" | "articles",
  { slug: string; at: string | null }[]
>;

/** GET /api/admin/overview */
export interface AdminOverview {
  generatedAt: string;
  /** videoNews: members waiting for Montakun Video (absent on a backend without it). */
  users: {
    total: number;
    new7d: number;
    banned: number;
    contributors: number;
    videoNews?: number;
  };
  prompts: {
    total: number;
    imported: number;
    byMembers: number;
    published7d: number;
    byKind: Record<"image" | "video" | "app" | "agent" | "skill", number>;
    byStatus: Record<PromptStatus, number>;
  };
  skills: number;
  activity: { likes: number; saves: number; comments: number; copies: number; tryRuns: number };
  /** articles: blog posts waiting for review; comments: reported ones (absent on older backends). */
  queues: { reports: number; pending: number; articles?: number; comments?: number };
  /** The last 14 days, oldest first, Vietnam time. */
  daily: { day: string; users: number; prompts: number }[];
  system: { host: "fly" | "render" | "local"; database: string; storage: string };
}

export interface Health {
  ok: boolean;
  host?: "fly" | "render" | "local";
  db: "pglite" | "postgres";
  auth: "dev" | "supabase";
  storage: "local" | "r2";
  version: string;
}

/** GET /api/ask/usage: free assistant answers left today and the price of one more. */
export interface AskUsage {
  signedIn: boolean;
  freeDaily: number;
  usedToday: number;
  remainingFree: number;
  cost: number;
  available?: number;
}

/** POST /api/ask: suggested prompts and skills, with an AI answer when one was written. */
export interface AskResult {
  id: string;
  mode: "answer" | "search" | "clarify";
  /** Mode "clarify": one question back about a vague description, with replies to tap. */
  clarify?: { question: string; options: string[] };
  reason?: "guest" | "busy" | "model_failed" | "nothing_found";
  answer: string | null;
  prompts: Card[];
  skills: Skill[];
  usage: AskUsage;
  charged: number;
  cached?: boolean;
  refunded?: boolean;
}
