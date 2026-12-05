import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import vi from "../../messages/vi.json";

const keys = (o: object, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v as object, `${p}${k}.`) : [`${p}${k}`],
  );

describe("messages", () => {
  it("EN and VI have the same keys (NFR-UI-07: no hard-coded strings)", () => {
    expect(keys(vi).sort()).toEqual(keys(en).sort());
  });
  it("never uses the banned marketing words", () => {
    const banned = /unleash|supercharge|revolutioni[sz]e|seamless|elevate|world's first|#1/i;
    expect(JSON.stringify(en)).not.toMatch(banned);
  });
});
