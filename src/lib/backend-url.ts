/**
 * Where the browser's /api/* calls go. Read from the environment on every request (in the
 * proxy, not in next.config.ts), so one build or Docker image works against any backend:
 * `docker run -e BACKEND_URL=https://api.example.com …`.
 */
export const DEFAULT_BACKEND_URL = "http://localhost:4000";

export function backendBase(raw: string | undefined = process.env.BACKEND_URL): string {
  const value = raw?.trim() || DEFAULT_BACKEND_URL;
  const u = new URL(value); // throws on a malformed BACKEND_URL: fail loudly, not silently
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error(`BACKEND_URL must be http(s), got ${u.protocol}`);
  }
  return `${u.origin}${u.pathname.replace(/\/+$/, "")}`;
}

/**
 * Target of a same-origin /api request on the backend. Only paths under /api/ are forwarded, and
 * the result always stays on the BACKEND_URL origin (no path tricks can change the host).
 */
export function backendApiUrl(pathname: string, search: string, base = backendBase()): URL | null {
  if (pathname !== "/api" && !pathname.startsWith("/api/")) return null;
  const target = new URL(`${base}${pathname}${search}`);
  return target.origin === new URL(base).origin ? target : null;
}
