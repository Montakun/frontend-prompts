/**
 * Curated model suggestions for the "Model" field of the share-prompt form.
 *
 * This is the ONE place to edit the list. Names are written the way people type them on the
 * site (lowercase, short), because the field stays free text: a suggestion only fills it in.
 * Models people already used on Montakun come from GET /api/prompts/models and are shown first.
 *
 * Reviewed December 2026 from vendor pages and model round-ups (Google, OpenAI, Anthropic,
 * Black Forest Labs, Midjourney, Kuaishou, Alibaba, ByteDance, Runway…). Versions move fast:
 * keep older versions that people still post with, add new ones at the top of their group.
 */

export type ModelGroup = "image" | "video" | "llm" | "agent";

export interface ModelSuggestion {
  /** Value written into the field. */
  name: string;
  /** Who makes it; shown next to the name and searched too. */
  vendor: string;
  group: ModelGroup;
}

const image = (name: string, vendor: string): ModelSuggestion => ({ name, vendor, group: "image" });
const video = (name: string, vendor: string): ModelSuggestion => ({ name, vendor, group: "video" });
const llm = (name: string, vendor: string): ModelSuggestion => ({ name, vendor, group: "llm" });
const agent = (name: string, vendor: string): ModelSuggestion => ({ name, vendor, group: "agent" });

export const MODEL_SUGGESTIONS: readonly ModelSuggestion[] = [
  // Image
  image("gpt image 2", "OpenAI"),
  image("nano banana pro", "Google (Gemini 3 Pro Image)"),
  image("nano banana 2", "Google"),
  image("imagen 4", "Google"),
  image("midjourney v8", "Midjourney"),
  image("midjourney v7", "Midjourney"),
  image("flux.2 pro", "Black Forest Labs"),
  image("flux.2 dev", "Black Forest Labs"),
  image("flux.2 klein", "Black Forest Labs"),
  image("flux.1 kontext", "Black Forest Labs"),
  image("flux 1.1 pro", "Black Forest Labs"),
  image("flux.1 dev", "Black Forest Labs"),
  image("seedream 4", "ByteDance"),
  image("ideogram 3", "Ideogram"),
  image("qwen-image", "Alibaba"),
  image("hunyuan image 3", "Tencent"),
  image("recraft v3", "Recraft"),
  image("grok imagine", "xAI"),
  image("sdxl", "Stability AI"),
  image("stable diffusion 3.5", "Stability AI"),
  image("sd 1.5", "Stability AI"),
  image("leonardo phoenix", "Leonardo.Ai"),
  // Video
  video("veo 3.1", "Google"),
  video("veo 3.1 lite", "Google"),
  video("veo 3", "Google"),
  video("kling 3.0", "Kuaishou"),
  video("kling 2.5", "Kuaishou"),
  video("wan 2.5", "Alibaba"),
  video("wan 2.2", "Alibaba (open weights)"),
  video("seedance 2.0", "ByteDance"),
  video("seedance 1.0 pro", "ByteDance"),
  video("runway gen-4.5", "Runway"),
  video("hailuo 02", "MiniMax"),
  video("luma ray 3", "Luma AI"),
  video("pika 2.2", "Pika"),
  video("ltx-2", "Lightricks"),
  video("hunyuan video", "Tencent (open weights)"),
  video("sora 2", "OpenAI"),
  video("grok imagine video", "xAI"),
  // Chat & app builders
  llm("claude opus", "Anthropic"),
  llm("claude sonnet", "Anthropic"),
  llm("claude haiku", "Anthropic"),
  llm("gpt-5", "OpenAI"),
  llm("chatgpt", "OpenAI"),
  llm("gemini 3 pro", "Google"),
  llm("gemini 3 flash", "Google"),
  llm("grok 4", "xAI"),
  llm("deepseek v3.2", "DeepSeek"),
  llm("qwen 3", "Alibaba"),
  llm("kimi k2", "Moonshot AI"),
  llm("llama 4", "Meta"),
  llm("mistral large", "Mistral AI"),
  llm("claude artifacts", "Anthropic"),
  llm("v0", "Vercel"),
  llm("lovable", "Lovable"),
  llm("bolt.new", "StackBlitz"),
  llm("google ai studio", "Google"),
  // Agents & coding tools
  agent("claude code", "Anthropic"),
  agent("codex", "OpenAI"),
  agent("gemini cli", "Google"),
  agent("cursor", "Anysphere"),
  agent("github copilot", "GitHub"),
  agent("windsurf", "Cognition"),
  agent("n8n", "n8n"),
  agent("comfyui", "Comfy Org"),
  agent("manus", "Manus"),
];
