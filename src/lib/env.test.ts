import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { parseEnv } = await import("./env");

describe("parseEnv", () => {
  it("treats empty values as unset (copied .env.example, empty Docker build args)", () => {
    const env = parseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      BACKEND_URL: " ",
    });
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBeUndefined();
    expect(env.BACKEND_URL).toBe("http://localhost:4000");
  });
  it("treats the placeholder `vercel pull` writes for a sensitive value as unset", () => {
    expect(parseEnv({ EDGE_SECRET: "[SENSITIVE]" }).EDGE_SECRET).toBeUndefined();
    expect(() => parseEnv({ EDGE_SECRET: "too short" })).toThrow();
  });
  it("still rejects a malformed or non-http(s) backend URL", () => {
    expect(() => parseEnv({ BACKEND_URL: "not a url" })).toThrow();
    expect(() => parseEnv({ BACKEND_URL: "backend:4000" })).toThrow();
  });
  it("shows Google only unless more sign-in methods are listed", () => {
    expect(parseEnv({}).SIGN_IN_PROVIDERS).toEqual(["google"]);
    expect(
      parseEnv({ SIGN_IN_PROVIDERS: " Google, email ,bogus,google" }).SIGN_IN_PROVIDERS,
    ).toEqual(["google", "email"]);
  });
});
