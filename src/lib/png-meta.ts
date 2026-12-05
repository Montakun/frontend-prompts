/**
 * Reads the text chunks of a PNG in the browser (SRS feature 3, PR-UP-03) and turns
 * A1111/Forge "parameters" or ComfyUI "prompt"/"workflow" into form values.
 * Pure: no DOM, works on ArrayBuffer. A PNG without metadata gives an empty prefill, never an error.
 */

export interface PngPrefill {
  source: "a1111" | "comfyui" | null;
  prompt?: string;
  negativePrompt?: string;
  model?: string;
  seed?: number;
  /** steps, cfg, sampler, scheduler, size… as shown in the params key/value list. */
  params: Record<string, string | number>;
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

export const isPng = (bytes: Uint8Array) => SIGNATURE.every((b, i) => bytes[i] === b);

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** keyword → text for every tEXt, zTXt and iTXt chunk before IDAT ends. */
export async function readPngText(buffer: ArrayBuffer): Promise<Record<string, string>> {
  const bytes = new Uint8Array(buffer);
  const out: Record<string, string> = {};
  if (bytes.length < 8 || !isPng(bytes)) return out;
  const view = new DataView(buffer);
  const latin1 = new TextDecoder("latin1");
  const utf8 = new TextDecoder("utf-8");
  let pos = 8;
  while (pos + 8 <= bytes.length) {
    const len = view.getUint32(pos);
    const type = latin1.decode(bytes.subarray(pos + 4, pos + 8));
    const start = pos + 8;
    const end = start + len;
    if (end > bytes.length) break;
    const data = bytes.subarray(start, end);
    try {
      if (type === "tEXt") {
        const z = data.indexOf(0);
        if (z > 0) out[latin1.decode(data.subarray(0, z))] = latin1.decode(data.subarray(z + 1));
      } else if (type === "zTXt") {
        const z = data.indexOf(0);
        if (z > 0)
          out[latin1.decode(data.subarray(0, z))] = latin1.decode(
            await inflate(data.subarray(z + 2)),
          );
      } else if (type === "iTXt") {
        const z = data.indexOf(0);
        if (z > 0) {
          const keyword = latin1.decode(data.subarray(0, z));
          const compressed = data[z + 1] === 1;
          let p = z + 3;
          const langEnd = data.indexOf(0, p);
          p = langEnd + 1;
          const trEnd = data.indexOf(0, p);
          p = trEnd + 1;
          if (langEnd >= 0 && trEnd >= 0) {
            const raw = data.subarray(p);
            out[keyword] = utf8.decode(compressed ? await inflate(raw) : raw);
          }
        }
      } else if (type === "IEND") {
        break;
      }
    } catch {
      // A broken chunk is skipped; the rest of the file may still help.
    }
    pos = end + 4; // skip CRC
  }
  return out;
}

/** Splits "Steps: 20, Sampler: Euler a, Lora hashes: \"a: 1, b: 2\"" on top-level commas. */
function splitParams(line: string): [string, string][] {
  const pairs: [string, string][] = [];
  const re = /\s*([\w \-/+.()]+?):\s*("(?:\\.|[^\\"])*"|[^,]*)(?:,|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) && m[0] !== "") {
    let v = m[2]!.trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\"/g, '"');
    pairs.push([m[1]!.trim(), v]);
  }
  return pairs;
}

const num = (v: string) => (/^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v);

/** A1111 / Forge "parameters" text. */
export function parseA1111(text: string): PngPrefill {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let paramIdx = -1;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (/^\s*Steps:\s*\d+/.test(lines[i]!)) {
      paramIdx = i;
      break;
    }
  }
  const body = paramIdx >= 0 ? lines.slice(0, paramIdx) : lines;
  const negIdx = body.findIndex((l) => l.startsWith("Negative prompt:"));
  const prompt = (negIdx >= 0 ? body.slice(0, negIdx) : body).join("\n").trim();
  const negativePrompt =
    negIdx >= 0
      ? body
          .slice(negIdx)
          .join("\n")
          .replace(/^Negative prompt:\s*/, "")
          .trim()
      : undefined;

  const result: PngPrefill = { source: "a1111", params: {} };
  if (prompt) result.prompt = prompt;
  if (negativePrompt) result.negativePrompt = negativePrompt;
  if (paramIdx >= 0) {
    for (const [k, v] of splitParams(lines.slice(paramIdx).join(", "))) {
      const key = k.toLowerCase();
      if (key === "seed") result.seed = Number(v);
      else if (key === "model") result.model = v;
      else if (key === "steps") result.params.steps = num(v);
      else if (key === "cfg scale") result.params.cfg = num(v);
      else if (key === "sampler") result.params.sampler = v;
      else if (key === "schedule type" || key === "scheduler") result.params.scheduler = v;
      else if (key === "size") result.params.size = v;
      else if (key === "denoising strength") result.params.denoise = num(v);
      else if (key === "clip skip") result.params.clipSkip = num(v);
    }
  }
  return result;
}

type ApiNode = { class_type?: string; inputs?: Record<string, unknown> };

const SAMPLERS = /^KSampler(Advanced)?$|SamplerCustom/;
const CHECKPOINTS = /CheckpointLoader|UNETLoader|UnetLoader/;

/** ComfyUI API-format graph from the "prompt" chunk. */
function fromComfyPrompt(graph: Record<string, ApiNode>): PngPrefill {
  const result: PngPrefill = { source: "comfyui", params: {} };
  const nodes = Object.values(graph).filter((n) => n && typeof n === "object");
  const textOf = (ref: unknown): string | undefined => {
    if (!Array.isArray(ref)) return typeof ref === "string" ? ref : undefined;
    const node = graph[String(ref[0])];
    const t = node?.inputs?.text ?? node?.inputs?.text_g;
    if (typeof t === "string") return t;
    // e.g. a conditioning combine node: follow its first input
    const next = node?.inputs?.conditioning ?? node?.inputs?.conditioning_1;
    return next ? textOf(next) : undefined;
  };
  const ckpt = nodes.find((n) => CHECKPOINTS.test(n.class_type ?? ""));
  const name = ckpt?.inputs?.ckpt_name ?? ckpt?.inputs?.unet_name;
  if (typeof name === "string") result.model = name.replace(/\.(safetensors|ckpt|pt|gguf)$/i, "");
  const sampler = nodes.find((n) => SAMPLERS.test(n.class_type ?? ""));
  const i = sampler?.inputs ?? {};
  const seed = i.seed ?? i.noise_seed;
  if (typeof seed === "number") result.seed = seed;
  if (typeof i.steps === "number") result.params.steps = i.steps;
  if (typeof i.cfg === "number") result.params.cfg = i.cfg;
  if (typeof i.sampler_name === "string") result.params.sampler = i.sampler_name;
  if (typeof i.scheduler === "string") result.params.scheduler = i.scheduler;
  const pos = textOf(i.positive);
  const neg = textOf(i.negative);
  if (pos) result.prompt = pos.trim();
  if (neg) result.negativePrompt = neg.trim();
  if (!result.prompt) {
    const enc = nodes.find((n) => /CLIPTextEncode/.test(n.class_type ?? ""));
    const t = enc?.inputs?.text;
    if (typeof t === "string") result.prompt = t.trim();
  }
  return result;
}

type UiNode = {
  id: number;
  type?: string;
  widgets_values?: unknown[];
  inputs?: { name: string; link: number | null }[];
};

/** ComfyUI UI-format graph from the "workflow" chunk (used when "prompt" is absent). */
function fromComfyWorkflow(wf: { nodes?: UiNode[]; links?: unknown[][] }): PngPrefill {
  const result: PngPrefill = { source: "comfyui", params: {} };
  const nodes = wf.nodes ?? [];
  const links = new Map((wf.links ?? []).map((l) => [l[0] as number, l[1] as number]));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const ckpt = nodes.find((n) => CHECKPOINTS.test(n.type ?? ""));
  const name = ckpt?.widgets_values?.[0];
  if (typeof name === "string") result.model = name.replace(/\.(safetensors|ckpt|pt|gguf)$/i, "");
  const sampler = nodes.find((n) => SAMPLERS.test(n.type ?? ""));
  const w = sampler?.widgets_values ?? [];
  if (sampler?.type === "KSampler") {
    const [seed, , steps, cfg, samplerName, scheduler] = w;
    if (typeof seed === "number") result.seed = seed;
    if (typeof steps === "number") result.params.steps = steps;
    if (typeof cfg === "number") result.params.cfg = cfg;
    if (typeof samplerName === "string") result.params.sampler = samplerName;
    if (typeof scheduler === "string") result.params.scheduler = scheduler;
  }
  const textFor = (input: string) => {
    const link = sampler?.inputs?.find((x) => x.name === input)?.link;
    const from = link != null ? byId.get(links.get(link) ?? -1) : undefined;
    const t = from?.widgets_values?.[0];
    return typeof t === "string" ? t.trim() : undefined;
  };
  const pos = textFor("positive");
  const neg = textFor("negative");
  if (pos) result.prompt = pos;
  if (neg) result.negativePrompt = neg;
  return result;
}

/** Turns the text chunks into a prefill. Unknown or broken metadata → `{ source: null }`. */
export function prefillFromChunks(chunks: Record<string, string>): PngPrefill {
  if (chunks.parameters) return parseA1111(chunks.parameters);
  for (const key of ["prompt", "workflow"] as const) {
    const raw = chunks[key];
    if (!raw) continue;
    try {
      const json = JSON.parse(raw) as unknown;
      if (!json || typeof json !== "object") continue;
      const r =
        key === "prompt"
          ? fromComfyPrompt(json as Record<string, ApiNode>)
          : fromComfyWorkflow(json as { nodes?: UiNode[] });
      if (r.prompt || r.model || Object.keys(r.params).length) return r;
    } catch {
      // not JSON: ignore
    }
  }
  return { source: null, params: {} };
}

export async function readPngPrefill(buffer: ArrayBuffer): Promise<PngPrefill> {
  return prefillFromChunks(await readPngText(buffer));
}
