import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "styles/theme.css"), "utf8").toLowerCase();
const read = (f: string) => JSON.parse(readFileSync(join(here, "../tokens", f), "utf8"));

describe("theme.css matches the design tokens", () => {
  it("has every Prompts colour", () => {
    const tokens = read("prompts.tokens.json").color.tokens as Array<{
      name: string;
      value: { light: string };
    }>;
    for (const t of tokens)
      expect(css, t.name).toContain(`--color-${t.name}: ${t.value.light.toLowerCase()};`);
  });
  it("has every Video shell colour", () => {
    const colors = read("video.tokens.json").color as Record<string, string>;
    for (const [name, hex] of Object.entries(colors))
      expect(css, name).toContain(`--color-${name}: ${hex.toLowerCase()};`);
  });
});
