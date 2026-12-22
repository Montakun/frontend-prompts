import { describe, expect, it } from "vitest";
import { MODEL_SUGGESTIONS } from "@/data/models";
import { compact, isListed, matches, modelSuggestionGroups } from "./model-suggestions";

const used = [
  { model: "veo 3.1 lite", count: 2 },
  { model: "flux 1.1 pro", count: 5 },
  { model: "my custom lora mix", count: 1 },
];

describe("model suggestions", () => {
  it("compacts names so dots, dashes, spaces and accents don't matter", () => {
    expect(compact("Flux.2 Pro")).toBe("flux2pro");
    expect(compact("Runway Gen-4.5")).toBe("runwaygen45");
    expect(compact("Đèn lồng")).toBe("denlong");
  });

  it("matches every word against the name or vendor", () => {
    expect(matches("flux2", "flux.2 pro")).toBe(true);
    expect(matches("google veo", "veo 3.1", "Google")).toBe(true);
    expect(matches("google kling", "kling 3.0", "Kuaishou")).toBe(false);
    expect(matches("   ", "anything")).toBe(true);
  });

  it("with no query: models used on Montakun first (by count), then every kind", () => {
    const groups = modelSuggestionGroups("", used);
    expect(groups.map((g) => g.key)).toEqual(["used", "image", "video", "llm", "agent"]);
    expect(groups[0]!.options.map((o) => o.value)).toEqual([
      "flux 1.1 pro",
      "veo 3.1 lite",
      "my custom lora mix",
    ]);
    expect(groups[0]!.options[0]!.count).toBe(5);
  });

  it("never lists a model twice (used wins over curated)", () => {
    const groups = modelSuggestionGroups("", used, MODEL_SUGGESTIONS, { perGroup: 100 });
    const values = groups.flatMap((g) => g.options.map((o) => compact(o.value)));
    expect(new Set(values).size).toBe(values.length);
    expect(groups.find((g) => g.key === "video")!.options.map((o) => o.value)).not.toContain(
      "veo 3.1 lite",
    );
  });

  it("filters as you type and puts names that start with the query first", () => {
    const groups = modelSuggestionGroups("kling", []);
    expect(groups.map((g) => g.key)).toEqual(["video"]);
    expect(groups[0]!.options.every((o) => o.value.startsWith("kling"))).toBe(true);
    const anthropic = modelSuggestionGroups("anthropic", []);
    expect(anthropic.flatMap((g) => g.options.map((o) => o.value))).toContain("claude code");
    expect(modelSuggestionGroups("zzzz-no-such-model", used)).toEqual([]);
  });

  it("caps each group", () => {
    const groups = modelSuggestionGroups("", [], MODEL_SUGGESTIONS, { perGroup: 2 });
    expect(groups.every((g) => g.options.length <= 2)).toBe(true);
  });

  it("knows when the typed text is already an option", () => {
    const groups = modelSuggestionGroups("veo 3.1", []);
    expect(isListed("Veo 3.1", groups)).toBe(true);
    expect(isListed("veo 9", groups)).toBe(false);
  });

  it("curated list has one of each kind and no duplicates", () => {
    const names = MODEL_SUGGESTIONS.map((m) => compact(m.name));
    expect(new Set(names).size).toBe(names.length);
    for (const g of ["image", "video", "llm", "agent"])
      expect(MODEL_SUGGESTIONS.some((m) => m.group === g)).toBe(true);
    expect(MODEL_SUGGESTIONS.every((m) => m.name === m.name.toLowerCase())).toBe(true);
  });
});
