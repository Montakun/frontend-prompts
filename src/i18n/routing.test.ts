import { describe, expect, it } from "vitest";
import { chosenPath, routing } from "./routing";

describe("language of an address without one", () => {
  it("is English for a new visitor, whatever the browser prefers", () => {
    expect(routing.defaultLocale).toBe("en");
    expect(routing.localeDetection).toBe(false);
    expect(chosenPath("/", undefined)).toBeNull();
    expect(chosenPath("/", "en")).toBeNull();
    expect(chosenPath("/", "https://evil.example")).toBeNull();
  });
  it("is Vietnamese for someone who picked it, and never changes a full address", () => {
    expect(chosenPath("/", "vi")).toBe("/vi");
    expect(chosenPath("/skills", "vi")).toBe("/vi/skills");
    expect(chosenPath("/en", "vi")).toBeNull();
    expect(chosenPath("/en/p/pho-1", "vi")).toBeNull();
    expect(chosenPath("/vi/skills", "vi")).toBeNull();
  });
});
