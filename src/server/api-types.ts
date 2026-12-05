// Shapes returned by the Montaku backend (repo Montakun/backend, src/modules/*/types.ts).
// Keep in step with the backend when its API changes.
import type { PromptKind, PromptLang } from "@montaku/core";

export interface PromptMediaView {
  kind: "image" | "video" | "screenshot";
  src: string;
  width: number;
  height: number;
  /** Video length as m:ss, shown on the ticket. */
  duration?: string;
}

export interface PromptAuthor {
  id: string;
  handle: string;
  displayName: string;
}

/** What a feed ticket needs. Never carries Credit numbers (NFR-UI-08). */
export interface PromptCard {
  id: string;
  serial: number;
  slug: string;
  kind: PromptKind;
  title: string;
  /** Title rewritten for the other locale, if the author or a translator gave one. */
  titleTranslations: Partial<Record<PromptLang, string>>;
  lang: PromptLang;
  model: string;
  /** Short spec for the ticket meta line: aspect, seconds or a tech label. */
  spec: { aspect?: string; seconds?: number; label?: string };
  author: PromptAuthor;
  likeCount: number;
  likedByViewer: boolean;
  /** Wide tickets take 6 of 12 columns on the feed. */
  wide: boolean;
  media: PromptMediaView;
  publishedAt: string;
}

export interface PromptDetail extends PromptCard {
  promptText: string;
  negativePrompt?: string;
  /** Machine translation of the prompt into the other language, if available. */
  translation?: { lang: PromptLang; text: string };
  params: Record<string, string | number>;
  seed?: number;
  copyCount: number;
  remixCount: number;
  license: string;
  remixChain: PromptCard[];
}

export interface FeedQuery {
  kind?: PromptKind;
  q?: string;
  cursor?: string;
  limit?: number;
}

export interface FeedPage {
  items: PromptCard[];
  nextCursor: string | null;
}

/** GET /api/prompts/:slug. `creditEarned` is present only when the viewer owns the ticket. */
export type TicketResponse = PromptDetail & { creditEarned?: number };

/** The signed-in person. Credit fields exist only here, for owner-only UI. */
export interface Viewer {
  id: string;
  handle: string;
  displayName: string;
  credit: { available: number; pending: number };
}
