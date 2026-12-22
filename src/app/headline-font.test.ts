import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import en from "../../messages/en.json";
import vi from "../../messages/vi.json";

it("the headline font has every letter of the headline", () => {
  const css = readFileSync(new URL("./headline-font.css", import.meta.url), "utf8");
  const has = new Set(
    [...css.matchAll(/U\+([0-9A-F]{4})/g)].map((m) => String.fromCodePoint(parseInt(m[1]!, 16))),
  );
  const letters = (en.hero.title + vi.hero.title).split(/<\/?em>/).flatMap((part) => [...part]);
  expect(letters.filter((c) => !has.has(c))).toEqual([]);
});
