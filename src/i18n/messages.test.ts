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
  it("keys never contain a dot (next-intl reads dots as nesting)", () => {
    expect(keys(en).filter((k) => k.split(".").some((part) => /[.]/.test(part)))).toEqual([]);
    const flat = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => [k, ...(v && typeof v === "object" ? flat(v) : [])]);
    expect(flat(en).filter((k) => k.includes("."))).toEqual([]);
  });
  it("VI only uses placeholders that EN passes", () => {
    const vars = (s: string) =>
      [...new Set([...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]))].sort();
    const get = (o: Record<string, unknown>, path: string) =>
      path.split(".").reduce<unknown>((acc, k) => (acc as Record<string, unknown>)[k], o) as string;
    for (const k of keys(en))
      expect([
        k,
        vars(get(vi as never, k)).filter((v) => !vars(get(en as never, k)).includes(v)),
      ]).toEqual([k, []]);
  });
  it("keeps the required SRS sentences (§14)", () => {
    expect(en.feed.end).toBe("That's every ticket this week. New ones print Monday.");
    expect(vi.feed.end).toBe("Hết phiếu tuần này. Thứ Hai in phiếu mới.");
    expect(en.profile.empty).toBe("Your ledger is empty. Your first ticket will be Nº {next}.");
    expect(en.credit.emptyHow).toBe(
      "Tickets earn stamps when people like them. Your first stamp arrives at 50 likes.",
    );
    expect(vi.credit.emptyHow).toBe(
      "Phiếu được nhiều người thích thì có tem. Tem đầu tiên đến ở mốc 50 lượt thích.",
    );
    expect(en.footer.credit).toBe(
      "Credit works only inside Montaku. It can't be exchanged for money.",
    );
  });
  it("never uses the banned marketing words", () => {
    const banned = /unleash|supercharge|revolutioni[sz]e|seamless|elevate|world's first|#1/i;
    expect(JSON.stringify(en)).not.toMatch(banned);
    // No exchange / transfer / withdraw action for Credit anywhere (UC-PR-06).
    expect(JSON.stringify(en)).not.toMatch(/withdraw|cash out|transfer credit|exchange credit/i);
  });
});
