import { backendBase } from "./backend-url";

/**
 * Two backends, one in use: BACKEND_URL (primary) answers while it is healthy, and
 * BACKEND_FALLBACK_URL (standby) takes over when the primary is down or too slow. Both use the
 * same database, so visitors notice nothing. Without a fallback everything goes to the primary.
 *
 * Every server instance remembers what it last saw. A healthy primary is checked again every 20 s
 * and a dead one every 30 s, in the background, so visitors do not wait for the check. Only the
 * first request of a new instance waits for one, and the first after a quiet minute: an idle
 * instance is frozen, and what it saw before says nothing about now.
 */
export const RECHECK_UP_MS = 20_000;
export const RECHECK_DOWN_MS = 30_000;
export const STALE_MS = 60_000;
export const PROBE_TIMEOUT_MS = 4_000;

export type BackendRole = "primary" | "fallback";
export interface Backend {
  role: BackendRole;
  base: string;
}

/** Keeps a serverless function alive until the promise settles (Vercel's waitUntil). */
export type KeepAlive = (work: Promise<unknown>) => void;

let up: boolean | undefined;
let checkedAt = 0;
let probing: Promise<void> | undefined;

export function resetBackendPool() {
  up = undefined;
  checkedAt = 0;
  probing = undefined;
}

export function primaryBackend(): Backend {
  return { role: "primary", base: backendBase() };
}

export function fallbackBackend(): Backend | null {
  const raw = process.env.BACKEND_FALLBACK_URL?.trim();
  return raw ? { role: "fallback", base: backendBase(raw) } : null;
}

export function markPrimary(isUp: boolean) {
  up = isUp;
  checkedAt = Date.now();
}

async function healthy(base: string): Promise<boolean> {
  try {
    const res = await fetch(`${base}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Checks the primary once; calls made meanwhile share the same check. */
export function probePrimary(): Promise<void> {
  probing ??= (async () => {
    const startedAt = Date.now();
    try {
      const ok = await healthy(primaryBackend().base);
      // A serverless instance can be frozen in the middle of a check and wake up minutes later.
      // That failure says nothing about the backend.
      const frozen = Date.now() - startedAt > PROBE_TIMEOUT_MS * 2;
      if (ok || !frozen) markPrimary(ok);
    } finally {
      probing = undefined;
    }
  })();
  return probing;
}

/** The backend to use for the next call. */
export async function pickBackend(keepAlive?: KeepAlive): Promise<Backend> {
  const primary = primaryBackend();
  const fallback = fallbackBackend();
  if (!fallback) return primary;
  const age = Date.now() - checkedAt;
  if (up === undefined || age > STALE_MS) {
    await probePrimary();
  } else if (age > (up ? RECHECK_UP_MS : RECHECK_DOWN_MS)) {
    const check = probePrimary();
    keepAlive?.(check);
  }
  return up === false ? fallback : primary;
}

const PRIMARY_TIMEOUT_MS = 10_000;
/** The standby may have to start its machine first. */
const FALLBACK_TIMEOUT_MS = 25_000;
const GATEWAY_ERRORS = [502, 503, 504];

/**
 * GET from the backend in use. When the primary does not answer, the same call goes to the
 * standby at once and later calls start there. Only for reads: a write must never be sent twice.
 */
export async function fetchBackend(
  path: string,
  init: RequestInit = {},
  keepAlive?: KeepAlive,
): Promise<Response> {
  const fallback = fallbackBackend();
  const first = await pickBackend(keepAlive);
  if (!fallback) return fetch(`${first.base}${path}`, init);

  const viaFallback = () =>
    fetch(`${fallback.base}${path}`, {
      ...init,
      signal: AbortSignal.timeout(FALLBACK_TIMEOUT_MS),
    });
  if (first.role === "fallback") return viaFallback();

  try {
    const res = await fetch(`${first.base}${path}`, {
      ...init,
      signal: AbortSignal.timeout(PRIMARY_TIMEOUT_MS),
    });
    if (!GATEWAY_ERRORS.includes(res.status)) return res;
    // One bad answer can be a single route; the health check decides for the calls that follow.
    keepAlive?.(probePrimary());
  } catch {
    markPrimary(false);
  }
  return viaFallback();
}
