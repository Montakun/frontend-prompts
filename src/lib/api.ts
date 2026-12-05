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

/**
 * Browser-side call to the backend through the /api rewrite (cookies ride along).
 * Throws ApiError for non-2xx; status 0 means the network failed.
 */
export async function api<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal,
      credentials: "same-origin",
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK", "Network error");
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : undefined;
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
