interface HeaderOptions {
  dev?: boolean;
  supabaseUrl?: string;
  /** PostHog, only when it is on (src/lib/analytics.ts). */
  analyticsUrl?: string;
}

/**
 * Response headers for every page. The CSP has no nonces yet, so Next's inline bootstrap scripts
 * need 'unsafe-inline'; the rest still closes the usual doors (plugins, <base> hijack, framing,
 * forms posting elsewhere, scripts from other hosts). Dev mode adds 'unsafe-eval' for React's
 * debugging tools and ws: for hot reload.
 */
export function contentSecurityPolicy({
  dev = false,
  supabaseUrl,
  analyticsUrl,
}: HeaderOptions = {}): string {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : null;
  const connect = [
    "'self'",
    // Presigned PUTs go straight to R2 (backend src/storage/r2.ts).
    "https://*.r2.cloudflarestorage.com",
    ...(supabase ? [supabase, supabase.replace(/^http/, "ws")] : []),
    ...(analyticsUrl ? [new URL(analyticsUrl).origin] : []),
    ...(dev ? ["ws:"] : []),
  ];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    // next/font and component styles inject <style>; Tailwind uses inline style attributes.
    "style-src": ["'self'", "'unsafe-inline'"],
    // Ticket media and avatars come from R2, OAuth providers or this site (/seed, /api/uploads).
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "media-src": ["'self'", "blob:", "https:"],
    // next/font self-hosts every font file; the headline's letters are inside the stylesheet.
    "font-src": ["'self'", "data:"],
    "connect-src": connect,
    "frame-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "worker-src": ["'self'", "blob:"],
  };
  return Object.entries(directives)
    .map(([k, v]) => `${k} ${v.join(" ")}`)
    .join("; ");
}

export function securityHeaders(opts: HeaderOptions = {}) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(opts) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    // Ignored by browsers over plain http (Docker demo); enforced once served over https.
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  ];
}
