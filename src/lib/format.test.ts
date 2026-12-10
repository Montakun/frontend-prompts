import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatDuration,
  initials,
  percent,
  promptNumber,
  safeFileHref,
  safeHttpUrl,
  signedAmount,
} from "./format";
import { queryString } from "./query";

describe("formatters", () => {
  it("numbers prompts as #482, never padded or locale-formatted", () => {
    expect(promptNumber(482)).toBe("#482");
    expect(promptNumber(12345)).toBe("#12345");
    expect(() => promptNumber(-1)).toThrow();
    expect(() => promptNumber(1.5)).toThrow();
  });
  it("formats bytes per locale", () => {
    expect(formatBytes(21 * 1024 * 1024)).toBe("21 MB");
    expect(formatBytes(1.5 * 1024 * 1024, "vi")).toBe("1,5 MB");
    expect(formatBytes(2048)).toBe("2 KB");
  });
  it("formats durations m:ss", () => {
    expect(formatDuration(8)).toBe("0:08");
    expect(formatDuration(61.4)).toBe("1:01");
  });
  it("clamps percentages", () => {
    expect(percent(50, 200)).toBe(25);
    expect(percent(300, 200)).toBe(100);
    expect(percent(1, 0)).toBe(0);
  });
  it("signs Credit amounts with a real minus", () => {
    expect(signedAmount(1240)).toBe("+1,240");
    expect(signedAmount(-40, "vi")).toBe("−40");
    expect(signedAmount(1240, "vi")).toBe("+1.240");
  });
  it("makes initials and filters links", () => {
    expect(initials("Minh Thư Nguyễn")).toBe("MN");
    expect(initials("an")).toBe("A");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("https://x.dev/a")).toBe("https://x.dev/a");
    expect(safeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
  });
  it("keeps file links same-origin or http(s)", () => {
    expect(safeFileHref("/api/uploads/local/skills/a.zip")).toBe("/api/uploads/local/skills/a.zip");
    expect(safeFileHref("https://cdn.example.com/a.zip")).toBe("https://cdn.example.com/a.zip");
    expect(safeFileHref("//evil.example/a.zip")).toBeNull();
    expect(safeFileHref("/\\evil.example/a.zip")).toBeNull();
    expect(safeFileHref("javascript:alert(1)")).toBeNull();
    expect(safeFileHref("data:application/zip;base64,AA==")).toBeNull();
    expect(safeFileHref(undefined)).toBeNull();
  });
  it("builds query strings without empty values", () => {
    expect(queryString({ tab: "new", kind: undefined, q: "" })).toBe("?tab=new");
    expect(queryString({})).toBe("");
  });
});

import { sameOriginUploadUrl } from "./upload";

describe("upload URLs", () => {
  it("routes backend local storage through the same-origin /api rewrite", () => {
    expect(
      sameOriginUploadUrl(
        "http://localhost:4000/api/uploads/local/u/a.png?token=x",
        "http://localhost:3000",
      ),
    ).toBe("/api/uploads/local/u/a.png?token=x");
    expect(
      sameOriginUploadUrl("https://r2.example.com/b/a.png?X-Amz=1", "http://localhost:3000"),
    ).toBe("https://r2.example.com/b/a.png?X-Amz=1");
  });
});
