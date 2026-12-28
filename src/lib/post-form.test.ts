import { describe, expect, it } from "vitest";
import {
  emptyDraft,
  firstOpenStep,
  normalizeTags,
  paramsToRecord,
  stepErrors,
  toBody,
  validateFiles,
} from "./post-form";

const MB = 1024 * 1024;
const media = {
  key: "u/1.png",
  kind: "image" as const,
  mime: "image/png",
  size: 100,
  width: 4,
  height: 5,
  previewUrl: "blob:x",
};

describe("file limits before upload (T-PO-01, T-UC-02)", () => {
  it("rejects a 21 MB image, a 101 MB video, a 61 s video and unknown types", () => {
    const { ok, problems } = validateFiles([
      { name: "a.png", type: "image/png", size: 21 * MB },
      { name: "b.mp4", type: "video/mp4", size: 101 * MB },
      { name: "c.mp4", type: "video/mp4", size: 5 * MB, durationS: 61 },
      { name: "d.pdf", type: "application/pdf", size: 1 },
      { name: "e.png", type: "image/png", size: 5 * MB },
    ]);
    expect(problems.map((p) => p.code)).toEqual(["imageSize", "videoSize", "videoLength", "type"]);
    expect(ok.map((f) => f.name)).toEqual(["e.png"]);
  });
  it("keeps at most 10 files", () => {
    const files = Array.from({ length: 4 }, (_, i) => ({
      name: `${i}.png`,
      type: "image/png",
      size: 1,
    }));
    const r = validateFiles(files, 8);
    expect(r.ok).toHaveLength(2);
    expect(r.problems).toEqual([{ code: "tooMany", max: 10 }]);
  });
});

describe("stepper validation", () => {
  it("lets step 1 pass without files and checks the required recipe on step 2", () => {
    const d = emptyDraft();
    expect(stepErrors(d, 1)).toEqual({});
    expect(stepErrors(d, 2)).toMatchObject({
      kind: "kindRequired",
      title: "titleRequired",
      promptText: "promptRequired",
      model: "modelRequired",
    });
    expect(firstOpenStep(d)).toBe(2);
  });
  it("needs a result for image and video prompts, not for app and agent", () => {
    const d = emptyDraft();
    expect(stepErrors({ ...d, kind: "image" }, 2).kind).toBe("mediaForKind");
    expect(stepErrors({ ...d, kind: "video" }, 2).kind).toBe("mediaForKind");
    expect(stepErrors({ ...d, kind: "agent" }, 2).kind).toBeUndefined();
    expect(stepErrors({ ...d, kind: "app" }, 2).kind).toBeUndefined();
    expect(firstOpenStep({ ...d, kind: "image" })).toBe(1);
  });
  it("asks to confirm the detected prompt language and checks the seed", () => {
    const d = {
      ...emptyDraft(),
      media: [media],
      kind: "image" as const,
      title: "Phở",
      promptText: "bát phở",
      model: "sdxl",
      seed: "12a",
    };
    expect(stepErrors(d, 2)).toEqual({ lang: "langUnconfirmed", seed: "seedInvalid" });
    expect(firstOpenStep({ ...d, seed: "12", langConfirmed: true })).toBe(3);
  });
  it("rejects a prompt over 20,000 characters", () => {
    expect(stepErrors({ ...emptyDraft(), promptText: "x".repeat(20_001) }, 2).promptText).toBe(
      "promptTooLong",
    );
  });
});

describe("request body", () => {
  it("turns params rows into numbers where they are numbers", () => {
    expect(
      paramsToRecord([
        { key: "steps", value: " 20 " },
        { key: "sampler", value: "euler" },
        { key: "", value: "x" },
      ]),
    ).toEqual({ steps: 20, sampler: "euler" });
  });
  it("normalises tags", () => {
    expect(normalizeTags(["#Phở", "phở", " street food "])).toEqual(["phở", "street-food"]);
  });
  it("defaults the license to CC BY 4.0 and strips preview URLs", () => {
    const body = toBody({ ...emptyDraft(), media: [media], seed: "7" }, false);
    expect(body.license).toBe("cc-by-4.0");
    expect(body.seed).toBe(7);
    expect(body.publish).toBe(false);
    expect(body.media?.[0]).not.toHaveProperty("previewUrl");
  });
});

describe("what the prompt is for (optional)", () => {
  it("is sent only once the author touched it; an emptied field is sent as empty", () => {
    const d = emptyDraft();
    expect(toBody(d, true)).not.toHaveProperty("purpose");
    expect(toBody({ ...d, purpose: "  Turn a selfie into a poster " }, true).purpose).toBe(
      "Turn a selfie into a poster",
    );
    expect(toBody({ ...d, purpose: "" }, true).purpose).toBe("");
  });
});

it("what it takes to use it is sent, or null to let the site decide", () => {
  expect(toBody(emptyDraft(), true).needs).toBeNull();
  expect(toBody({ ...emptyDraft(), needs: "key" }, true).needs).toBe("key");
});
