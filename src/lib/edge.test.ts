import { afterEach, describe, expect, it, vi } from "vitest";
import { edgeHeaders, forwardedHeaders, visitorIp } from "./edge";

afterEach(() => vi.unstubAllEnvs());

describe("edge headers", () => {
  it("sends nothing until EDGE_SECRET is set", () => {
    vi.stubEnv("EDGE_SECRET", "");
    expect(edgeHeaders("1.2.3.4")).toEqual({});
  });

  it("names the visitor only when asked, so shared calls stay the same for everybody", () => {
    vi.stubEnv("EDGE_SECRET", "s");
    expect(edgeHeaders()).toEqual({ "x-montakun-edge": "s" });
    expect(edgeHeaders("1.2.3.4")).toEqual({
      "x-montakun-edge": "s",
      "x-montakun-client-ip": "1.2.3.4",
    });
  });

  it("replaces what a visitor claims and keeps their other headers", () => {
    const incoming = new Headers({
      cookie: "a=1",
      "x-forwarded-for": "1.2.3.4, 10.0.0.1",
      "x-montakun-edge": "guess",
      "x-montakun-client-ip": "9.9.9.9",
    });
    vi.stubEnv("EDGE_SECRET", "s");
    const h = forwardedHeaders(incoming, new URL("https://api.example.com/api/me"));
    expect(h.get("x-montakun-edge")).toBe("s");
    expect(h.get("x-montakun-client-ip")).toBe("1.2.3.4");
    expect(h.get("cookie")).toBe("a=1");
    expect(h.get("host")).toBe("api.example.com");

    vi.stubEnv("EDGE_SECRET", "");
    const none = forwardedHeaders(incoming, new URL("https://api.example.com/api/me"));
    expect(none.has("x-montakun-edge")).toBe(false);
    expect(none.has("x-montakun-client-ip")).toBe(false);
  });

  it("behind the Cloudflare tunnel believes only CF-Connecting-IP", () => {
    const h = new Headers({ "x-forwarded-for": "9.9.9.9, 1.2.3.4", "cf-connecting-ip": "1.2.3.4" });
    // Anywhere else a visitor could send that header.
    expect(visitorIp(h)).toBe("9.9.9.9");
    vi.stubEnv("TRUST_CF_CONNECTING_IP", "1");
    expect(visitorIp(h)).toBe("1.2.3.4");
    expect(visitorIp(new Headers({ "x-forwarded-for": "9.9.9.9" }))).toBeNull();
  });
});
