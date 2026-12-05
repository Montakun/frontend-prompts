import { describe, expect, it } from "vitest";
import { makePng, toArrayBuffer } from "@/test/png-fixture";
import { parseA1111, prefillFromChunks, readPngPrefill, readPngText } from "./png-meta";

const A1111 = `cinematic photo of a phở stall at dawn, steam, 35mm
lantern light
Negative prompt: blurry, lowres
Steps: 28, Sampler: DPM++ 2M Karras, CFG scale: 6.5, Seed: 1234567, Size: 832x1216, Model hash: 31e35c80fc, Model: sdxl_base_1.0, Lora hashes: "pho: abc, steam: def", Version: v1.10.1`;

const COMFY_PROMPT = JSON.stringify({
  "3": {
    class_type: "KSampler",
    inputs: {
      seed: 42,
      steps: 20,
      cfg: 7,
      sampler_name: "euler",
      scheduler: "normal",
      positive: ["6", 0],
      negative: ["7", 0],
      model: ["4", 0],
    },
  },
  "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "juggernautXL.safetensors" } },
  "6": { class_type: "CLIPTextEncode", inputs: { text: "lotus pond, Huế, morning fog" } },
  "7": { class_type: "CLIPTextEncode", inputs: { text: "text, watermark" } },
});

const COMFY_WORKFLOW = JSON.stringify({
  nodes: [
    { id: 1, type: "CheckpointLoaderSimple", widgets_values: ["flux1-dev.safetensors"] },
    {
      id: 2,
      type: "KSampler",
      widgets_values: [99, "fixed", 30, 3.5, "dpmpp_2m", "karras", 1],
      inputs: [
        { name: "positive", link: 10 },
        { name: "negative", link: 11 },
      ],
    },
    { id: 3, type: "CLIPTextEncode", widgets_values: ["a paper ticket on a desk"] },
    { id: 4, type: "CLIPTextEncode", widgets_values: ["blurry"] },
  ],
  links: [
    [10, 3, 0, 2, 1, "CONDITIONING"],
    [11, 4, 0, 2, 2, "CONDITIONING"],
  ],
});

describe("readPngText", () => {
  it("reads tEXt, zTXt and iTXt (plain and compressed)", async () => {
    const png = makePng([
      { type: "tEXt", key: "parameters", text: "hello" },
      { type: "zTXt", key: "comment", text: "zipped" },
      { type: "iTXt", key: "prompt", text: "phở bò" },
      { type: "iTXt", key: "workflow", text: "Đà Lạt", compressed: true },
    ]);
    expect(await readPngText(toArrayBuffer(png))).toEqual({
      parameters: "hello",
      comment: "zipped",
      prompt: "phở bò",
      workflow: "Đà Lạt",
    });
  });
  it("returns nothing for a PNG without text and for non-PNG bytes", async () => {
    expect(await readPngText(toArrayBuffer(makePng()))).toEqual({});
    expect(await readPngText(new TextEncoder().encode("GIF89a....").buffer)).toEqual({});
  });
  it("survives a truncated file", async () => {
    const png = makePng([{ type: "tEXt", key: "parameters", text: "x".repeat(50) }]);
    expect(await readPngText(toArrayBuffer(png.subarray(0, 40)))).toEqual({});
  });
});

describe("A1111 / Forge parameters", () => {
  it("prefills prompt, negative, model, seed, steps, CFG, sampler", () => {
    const r = parseA1111(A1111);
    expect(r.prompt).toBe("cinematic photo of a phở stall at dawn, steam, 35mm\nlantern light");
    expect(r.negativePrompt).toBe("blurry, lowres");
    expect(r.model).toBe("sdxl_base_1.0");
    expect(r.seed).toBe(1234567);
    expect(r.params).toMatchObject({
      steps: 28,
      cfg: 6.5,
      sampler: "DPM++ 2M Karras",
      size: "832x1216",
    });
  });
  it("keeps a prompt with no params line", () => {
    expect(parseA1111("just a prompt")).toEqual({
      source: "a1111",
      prompt: "just a prompt",
      params: {},
    });
  });
});

describe("ComfyUI", () => {
  it("follows links in the API graph (prompt chunk)", () => {
    const r = prefillFromChunks({ prompt: COMFY_PROMPT });
    expect(r).toEqual({
      source: "comfyui",
      prompt: "lotus pond, Huế, morning fog",
      negativePrompt: "text, watermark",
      model: "juggernautXL",
      seed: 42,
      params: { steps: 20, cfg: 7, sampler: "euler", scheduler: "normal" },
    });
  });
  it("falls back to the UI workflow chunk", () => {
    const r = prefillFromChunks({ workflow: COMFY_WORKFLOW });
    expect(r.model).toBe("flux1-dev");
    expect(r.prompt).toBe("a paper ticket on a desk");
    expect(r.negativePrompt).toBe("blurry");
    expect(r.seed).toBe(99);
    expect(r.params).toMatchObject({ steps: 30, cfg: 3.5, sampler: "dpmpp_2m" });
  });
  it("ignores broken JSON without throwing", () => {
    expect(prefillFromChunks({ prompt: "{nope" })).toEqual({ source: null, params: {} });
  });
});

it("reads a whole PNG end to end", async () => {
  const png = makePng([{ type: "tEXt", key: "parameters", text: A1111 }]);
  const r = await readPngPrefill(toArrayBuffer(png));
  expect(r.source).toBe("a1111");
  expect(r.seed).toBe(1234567);
});
