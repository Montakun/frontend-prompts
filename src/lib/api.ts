import type { ApiErrorBody } from "@/server/api-types";

/** Error from a same-origin /api call, with the contract's code and Retry-After when given. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfter?: number,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** The backend host is down. The proxy (src/proxy.ts) notices and moves to the standby. */
const GATEWAY_ERRORS = [502, 503, 504];
const RETRY_AFTER_MS = 1_000;

function parse(text: string): unknown {
  try {
    return text ? JSON.parse(text) : undefined;
  } catch {
    return undefined; // a host's own error page is HTML
  }
}

/**
 * Browser-side call to the backend through the /api rewrite (cookies ride along).
 * A read that meets a dead host is repeated once; a write never is.
 * Throws ApiError for non-2xx; status 0 means the network failed.
 */
export async function api<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const method = init.method ?? (init.body === undefined ? "GET" : "POST");
  const call = () =>
    fetch(`/api${path}`, {
      method,
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal,
      credentials: "same-origin",
    });
  let res: Response;
  try {
    res = await call();
    if (method === "GET" && GATEWAY_ERRORS.includes(res.status)) {
      await new Promise((r) => setTimeout(r, RETRY_AFTER_MS));
      res = await call();
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK", "Network error");
  }
  if (res.status === 204) return undefined as T;
  const data = parse(await res.text());
  if (!res.ok) {
    const err = (data as ApiErrorBody | undefined)?.error;
    const ra = Number(res.headers.get("Retry-After"));
    throw new ApiError(
      res.status,
      err?.code ?? "INTERNAL",
      err?.message ?? res.statusText,
      Number.isFinite(ra) && ra > 0 ? ra : undefined,
      err?.details,
    );
  }
  return data as T;
}
