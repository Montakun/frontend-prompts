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
  it("keeps the required SRS sentences (§14, reworded in plain language by the PO)", () => {
    expect(en.feed.end).toBe("You've seen every prompt this week. New picks arrive on Monday.");
    expect(vi.feed.end).toBe("Bạn đã xem hết prompt tuần này. Thứ Hai có lượt chọn mới.");
    expect(en.profile.empty).toBe("You haven't shared a prompt yet.");
    expect(en.credit.emptyHow).toBe(
      "Your prompts earn Credit when people like them. The first reward comes at 50 likes.",
    );
    expect(vi.credit.emptyHow).toBe(
      "Prompt của bạn được nhiều người thích thì nhận Credit. Mốc thưởng đầu tiên là 50 lượt thích.",
    );
    expect(en.footer.credit).toBe(
      "Credit works only inside Montakun. It can't be exchanged for money.",
    );
  });
  it("says what the site is in plain words: no ticket / stamp / print metaphor (PO, 05/12/2026)", () => {
    const values = (o: object): string[] =>
      Object.values(o).flatMap((v) => (v && typeof v === "object" ? values(v) : [String(v)]));
    const enTheme = /\b(tickets?|stamps?|ledger|print(s|ed|ing)?|proof|recipe|desk)\b|Nº/i;
    const viTheme = /phiếu|\btem\b|sổ (cái|phiếu)|bản in|in phiếu|công thức|bàn kiểm duyệt|Nº/i;
    expect(values(en).filter((v) => enTheme.test(v))).toEqual([]);
    expect(values(vi).filter((v) => viTheme.test(v))).toEqual([]);
  });
  it("never uses the banned marketing words", () => {
    const banned = /unleash|supercharge|revolutioni[sz]e|seamless|elevate|world's first|#1/i;
    expect(JSON.stringify(en)).not.toMatch(banned);
    // No exchange / transfer / withdraw action for Credit anywhere (UC-PR-06).
    expect(JSON.stringify(en)).not.toMatch(/withdraw|cash out|transfer credit|exchange credit/i);
  });
});
