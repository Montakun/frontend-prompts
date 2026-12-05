import { describe, expect, it } from "vitest";
import { backendApiUrl, backendBase } from "./backend-url";

describe("backendBase", () => {
  it("defaults to the local backend and trims trailing slashes", () => {
    expect(backendBase(undefined)).toBe("http://localhost:4000");
    expect(backendBase("")).toBe("http://localhost:4000");
    expect(backendBase("http://backend:4000/")).toBe("http://backend:4000");
    expect(backendBase("https://api.example.com/base//")).toBe("https://api.example.com/base");
  });
  it("refuses anything but http(s)", () => {
    expect(() => backendBase("file:///etc/passwd")).toThrow();
    expect(() => backendBase("not a url")).toThrow();
  });
});

describe("backendApiUrl", () => {
  const base = "http://backend:4000";
  it("forwards /api paths with the query string", () => {
    expect(backendApiUrl("/api/prompts", "?tab=new", base)?.toString()).toBe(
      "http://backend:4000/api/prompts?tab=new",
    );
    expect(backendApiUrl("/api/uploads/local/a/b.png", "", base)?.toString()).toBe(
      "http://backend:4000/api/uploads/local/a/b.png",
    );
  });
  it("ignores non-API paths", () => {
    expect(backendApiUrl("/en/api", "", base)).toBeNull();
    expect(backendApiUrl("/apiary", "", base)).toBeNull();
  });
  it("never leaves the backend origin", () => {
    expect(backendApiUrl("/api/@evil.example/x", "", base)?.host).toBe("backend:4000");
    expect(backendApiUrl("/api/../../x", "", base)?.host).toBe("backend:4000");
  });
});
