import { detectPromptLang, LIMITS, type PromptLicense } from "@montakun/core";
import type { CreatePromptBody } from "@/server/api-types";
import { safeHttpUrl } from "./format";
import { normalizeTags } from "./post-form";

/**
 * "Share a skill" and "Share a workflow": both are posted as an agent prompt that brings its own
 * skill, so they get likes, comments, search and moderation like every other prompt.
 */
export type ShareMode = "skill" | "workflow";

export interface ShareDraft {
  name: string;
  description: string;
  /** What it runs in: "claude code", "n8n"… */
  app: string;
  /** Skill: the whole SKILL.md. Workflow: how it works, step by step. */
  text: string;
  url: string;
  tags: string[];
  license: Exclude<PromptLicense, "custom">;
  /** Exported workflow, already uploaded. */
  file: { key: string; name: string } | null;
}

export const emptyShare = (): ShareDraft => ({
  name: "",
  description: "",
  app: "",
  text: "",
  url: "",
  tags: [],
  license: "cc-by-4.0",
  file: null,
});

export const SHARE_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  descriptionMin: 10,
  descriptionMax: 500,
  textMin: 30,
  textMax: LIMITS.promptMaxChars,
  fileMaxBytes: 2 * 1024 * 1024,
};

export type ShareError = "name" | "description" | "app" | "text" | "textTooLong" | "url";

export function shareErrors(d: ShareDraft): Partial<Record<keyof ShareDraft, ShareError>> {
  const e: Partial<Record<keyof ShareDraft, ShareError>> = {};
  if (d.name.trim().length < SHARE_LIMITS.nameMin) e.name = "name";
  if (d.description.trim().length < SHARE_LIMITS.descriptionMin) e.description = "description";
  if (!d.app.trim()) e.app = "app";
  if (d.text.trim().length < SHARE_LIMITS.textMin) e.text = "text";
  else if (d.text.length > SHARE_LIMITS.textMax) e.text = "textTooLong";
  if (d.url.trim() && !safeHttpUrl(d.url.trim())) e.url = "url";
  return e;
}

export function shareBody(mode: ShareMode, d: ShareDraft): CreatePromptBody {
  const name = d.name.trim();
  const url = d.url.trim() ? safeHttpUrl(d.url.trim()) : null;
  return {
    kind: "agent",
    title: name,
    promptText: d.text.trim(),
    lang: detectPromptLang(`${d.description}\n${d.text}`),
    model: d.app.trim(),
    license: d.license,
    tags: normalizeTags(d.tags),
    media: [],
    newSkill: {
      name,
      type: mode === "skill" ? "skill_md" : "comfyui_workflow",
      description: d.description.trim(),
      ...(url ? { url } : {}),
      ...(d.file ? { fileKey: d.file.key } : {}),
    },
    publish: true,
  };
}

/** Name and description from the front matter of a SKILL.md, when it has one. */
export function readFrontMatter(markdown: string): { name?: string; description?: string } {
  const block = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(markdown)?.[1];
  if (!block) return {};
  const out: { name?: string; description?: string } = {};
  const lines = block.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = /^(name|description):\s*(.*)$/.exec(lines[i]!);
    if (!m) continue;
    const parts = [/^[>|][+-]?$/.test(m[2]!) ? "" : m[2]!];
    // YAML goes on over the indented lines that follow.
    while (/^\s+\S/.test(lines[i + 1] ?? "")) parts.push(lines[++i]!.trim());
    const value = parts
      .join(" ")
      .trim()
      .replace(/^(["'])(.*)\1$/, "$2");
    if (value) out[m[1] as "name" | "description"] = value;
  }
  return out;
}

/** The app an exported workflow file comes from, read from its shape. Null when unknown. */
export function workflowApp(json: unknown): string | null {
  if (typeof json !== "object" || json === null) return null;
  const o = json as Record<string, unknown>;
  if (Array.isArray(o.nodes) && typeof o.connections === "object") return "n8n";
  if (Array.isArray(o.nodes) && "last_node_id" in o) return "comfyui";
  if (Object.values(o).some((v) => typeof v === "object" && v !== null && "class_type" in v))
    return "comfyui";
  if (Array.isArray(o.flow) && "metadata" in o) return "make.com";
  return null;
}

export const WORKFLOW_APPS = [
  "n8n",
  "comfyui",
  "make.com",
  "zapier",
  "dify",
  "langflow",
  "flowise",
  "power automate",
] as const;
