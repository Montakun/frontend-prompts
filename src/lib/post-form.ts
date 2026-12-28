import {
  LIMITS,
  mediaRequired,
  type PromptKind,
  type PromptLang,
  type PromptLicense,
} from "@montakun/core";
import type {
  CreatePromptBody,
  Needs,
  NewSkill,
  SkillChip,
  UploadedMedia,
} from "@/server/api-types";

/** Post wizard rules (UC-PR-02, SRS §2). Pure, so the stepper and the tests share them. */

export const MAX_FILES = LIMITS.mediaPerPrompt;
export const ACCEPTED_MIME = /^(image\/(png|jpeg|webp|gif|avif)|video\/(mp4|webm|quicktime))$/;
/** Avatar 2 MB, cover 5 MB (BA decision 6, 05/12/2026). */
export const PROFILE_LIMITS = {
  avatar: LIMITS.avatarMaxBytes,
  cover: LIMITS.coverMaxBytes,
} as const;

export type FileProblem =
  | { code: "type"; name: string }
  | { code: "imageSize"; name: string }
  | { code: "videoSize"; name: string }
  | { code: "videoLength"; name: string }
  | { code: "tooMany"; max: number };

export interface FileInfo {
  name: string;
  type: string;
  size: number;
  /** Seconds, for videos (read from a <video> element before upload). */
  durationS?: number;
}

/** Checks a batch of new files against what is already attached, before any upload. */
export function validateFiles(
  files: FileInfo[],
  alreadyAttached = 0,
): { ok: FileInfo[]; problems: FileProblem[] } {
  const problems: FileProblem[] = [];
  const ok: FileInfo[] = [];
  for (const f of files) {
    if (!ACCEPTED_MIME.test(f.type)) problems.push({ code: "type", name: f.name });
    else if (f.type.startsWith("image/") && f.size > LIMITS.imageMaxBytes)
      problems.push({ code: "imageSize", name: f.name });
    else if (f.type.startsWith("video/") && f.size > LIMITS.videoMaxBytes)
      problems.push({ code: "videoSize", name: f.name });
    else if (
      f.type.startsWith("video/") &&
      f.durationS != null &&
      f.durationS > LIMITS.videoMaxSeconds
    )
      problems.push({ code: "videoLength", name: f.name });
    else ok.push(f);
  }
  const room = Math.max(0, MAX_FILES - alreadyAttached);
  if (ok.length > room) {
    problems.push({ code: "tooMany", max: MAX_FILES });
    ok.length = room;
  }
  return { ok, problems };
}

export interface ParamRow {
  key: string;
  value: string;
}

export interface PostDraft {
  kind: PromptKind | "";
  title: string;
  /** What it is for (optional). null: not touched, so nothing is sent. */
  purpose: string | null;
  /** What it takes to use it. null: the site works it out when it is published. */
  needs: Needs | null;
  promptText: string;
  lang: PromptLang;
  /** True once the author confirmed (or changed) the detected language. */
  langConfirmed: boolean;
  negativePrompt: string;
  model: string;
  params: ParamRow[];
  seed: string;
  skills: SkillChip[];
  newSkill: NewSkill | null;
  tags: string[];
  license: Exclude<PromptLicense, "custom">;
  media: (UploadedMedia & { previewUrl: string })[];
}

export const emptyDraft = (): PostDraft => ({
  kind: "",
  title: "",
  purpose: null,
  needs: null,
  promptText: "",
  lang: "en",
  langConfirmed: false,
  negativePrompt: "",
  model: "",
  params: [],
  seed: "",
  skills: [],
  newSkill: null,
  tags: [],
  license: "cc-by-4.0",
  media: [],
});

export type FieldError =
  | "mediaRequired"
  | "kindRequired"
  | "mediaForKind"
  | "titleRequired"
  | "titleTooLong"
  | "promptRequired"
  | "promptTooLong"
  | "modelRequired"
  | "seedInvalid"
  | "langUnconfirmed";

export const TITLE_MAX = 120;
export const PURPOSE_MAX = 140;

/** Errors per step: 1 = results, 2 = recipe. Step 3 publishes when both are clean. */
export function stepErrors(
  d: PostDraft,
  step: 1 | 2,
): Partial<Record<keyof PostDraft, FieldError>> {
  const e: Partial<Record<keyof PostDraft, FieldError>> = {};
  // Results are optional at step 1: app and agent prompts may be text only. Image and video
  // prompts still need at least one file; that is checked once the kind is known (step 2).
  if (step === 1) return e;
  if (!d.kind) e.kind = "kindRequired";
  else if (d.media.length === 0 && mediaRequired(d.kind)) e.kind = "mediaForKind";
  if (!d.title.trim()) e.title = "titleRequired";
  else if (d.title.trim().length > TITLE_MAX) e.title = "titleTooLong";
  if (!d.promptText.trim()) e.promptText = "promptRequired";
  else if (d.promptText.length > LIMITS.promptMaxChars) e.promptText = "promptTooLong";
  else if (!d.langConfirmed) e.lang = "langUnconfirmed";
  if (!d.model.trim()) e.model = "modelRequired";
  if (d.seed.trim() && !/^\d{1,20}$/.test(d.seed.trim())) e.seed = "seedInvalid";
  return e;
}

/** First step that still has errors, or 3 when the ticket is ready to print. */
export function firstOpenStep(d: PostDraft): 1 | 2 | 3 {
  if (Object.keys(stepErrors(d, 1)).length) return 1;
  const e2 = stepErrors(d, 2);
  if (e2.kind === "mediaForKind") return 1; // an image / video prompt still missing its result
  if (Object.keys(e2).length) return 2;
  return 3;
}

/** "Steps", " 20 " → { steps: 20 }. Empty keys are dropped; numeric strings become numbers. */
export function paramsToRecord(rows: ParamRow[]): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const { key, value } of rows) {
    const k = key.trim();
    const v = value.trim();
    if (!k || !v) continue;
    out[k] = /^-?\d+(\.\d+)?$/.test(v) && v.length < 16 ? Number(v) : v;
  }
  return out;
}

export function recordToParams(r: Record<string, string | number>): ParamRow[] {
  return Object.entries(r).map(([key, value]) => ({ key, value: String(value) }));
}

/** Tags: lowercase, no '#', unique, max 10 (blog posts: 5) of ≤ 32 chars. */
export function normalizeTags(raw: string[], max = 10): string[] {
  const seen = new Set<string>();
  for (const t of raw) {
    const v = t.trim().replace(/^#+/, "").toLowerCase().replace(/\s+/g, "-").slice(0, 32);
    if (v) seen.add(v);
    if (seen.size >= max) break;
  }
  return [...seen];
}

/** Request body for POST /prompts (or PATCH). Drafts may be partial (BA decision 1). */
export function toBody(d: PostDraft, publish: boolean): Partial<CreatePromptBody> {
  const seed = d.seed.trim() ? Number(d.seed.trim()) : undefined;
  return {
    ...(d.kind ? { kind: d.kind } : {}),
    title: d.title.trim(),
    ...(d.purpose != null ? { purpose: d.purpose.trim() } : {}),
    needs: d.needs,
    promptText: d.promptText,
    ...(d.negativePrompt.trim() ? { negativePrompt: d.negativePrompt.trim() } : {}),
    lang: d.lang,
    model: d.model.trim(),
    params: paramsToRecord(d.params),
    ...(seed != null && Number.isFinite(seed) ? { seed } : {}),
    license: d.license,
    skillIds: d.skills.map((s) => s.id),
    ...(d.newSkill ? { newSkill: d.newSkill } : {}),
    tags: normalizeTags(d.tags),
    media: d.media.map(({ previewUrl: _p, ...m }) => m),
    publish,
  };
}

/** Kind guess from the uploaded results: any video → video, else image. */
export const guessKind = (media: { kind: string }[]): PromptKind =>
  media.some((m) => m.kind === "video") ? "video" : "image";
