import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

const directive = (csp: string, name: string) =>
  csp
    .split("; ")
    .find((d) => d.startsWith(`${name} `))
    ?.slice(name.length + 1)
    .split(" ");

describe("contentSecurityPolicy", () => {
  it("locks down plugins, framing, <base> and form targets", () => {
    const csp = contentSecurityPolicy();
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "base-uri")).toEqual(["'self'"]);
    expect(directive(csp, "form-action")).toEqual(["'self'"]);
  });
  it("only loads scripts from this site, and eval only in dev", () => {
    expect(directive(contentSecurityPolicy(), "script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(directive(contentSecurityPolicy({ dev: true }), "script-src")).toContain(
      "'unsafe-eval'",
    );
  });
  it("lets the browser reach Supabase Auth and R2 uploads, nothing else cross-origin", () => {
    const connect = directive(
      contentSecurityPolicy({ supabaseUrl: "https://abc.supabase.co/" }),
      "connect-src",
    );
    expect(connect).toEqual([
      "'self'",
      "https://*.r2.cloudflarestorage.com",
      "https://abc.supabase.co",
      "wss://abc.supabase.co",
    ]);
  });
  it("lets the browser reach PostHog only when it is on", () => {
    const connect = (analyticsUrl?: string) =>
      directive(contentSecurityPolicy({ analyticsUrl }), "connect-src");
    expect(connect("https://eu.i.posthog.com/")).toContain("https://eu.i.posthog.com");
    expect(connect()).toEqual(["'self'", "https://*.r2.cloudflarestorage.com"]);
  });
  it("ships the CSP with the other headers", () => {
    const keys = securityHeaders().map((h) => h.key);
    expect(keys).toContain("Content-Security-Policy");
    expect(keys).toContain("X-Frame-Options");
  });
});
