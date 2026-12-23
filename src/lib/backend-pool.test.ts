import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchBackend,
  pickBackend,
  RECHECK_DOWN_MS,
  RECHECK_UP_MS,
  resetBackendPool,
  STALE_MS,
} from "./backend-pool";

const PRIMARY = "https://primary.test";
const FALLBACK = "https://standby.test";
let primary: (url: string, init?: RequestInit) => Promise<Response>;
const calls: string[] = [];

beforeEach(() => {
  resetBackendPool();
  calls.length = 0;
  primary = async () => new Response("primary");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("BACKEND_URL", PRIMARY);
  vi.stubEnv("BACKEND_FALLBACK_URL", FALLBACK);
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push(url);
    return new URL(url).origin === PRIMARY ? primary(url, init) : new Response("standby");
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const down = async () => {
  throw new TypeError("fetch failed");
};
const role = async () => (await pickBackend()).role;
/** One pick that starts a due background check, then waits for that check. */
async function recheck() {
  const work: Promise<unknown>[] = [];
  await pickBackend((p) => work.push(p));
  await Promise.all(work);
  return work.length;
}

describe("pickBackend", () => {
  it("uses the primary while it is healthy", async () => {
    expect(await role()).toBe("primary");
    expect(calls).toEqual([`${PRIMARY}/api/health`]);
    await pickBackend();
    expect(calls).toHaveLength(1);
  });

  it("does not check anything when there is no standby", async () => {
    vi.stubEnv("BACKEND_FALLBACK_URL", "");
    primary = down;
    expect(await role()).toBe("primary");
    expect(calls).toEqual([]);
  });

  it("switches to the standby and back again", async () => {
    expect(await role()).toBe("primary");
    primary = down;
    vi.advanceTimersByTime(RECHECK_UP_MS + 1);
    expect(await recheck()).toBe(1);
    expect(await role()).toBe("fallback");

    primary = async () => new Response("ok");
    expect(await role()).toBe("fallback");
    vi.advanceTimersByTime(RECHECK_DOWN_MS + 1);
    expect(await recheck()).toBe(1);
    expect(await role()).toBe("primary");
  });

  it("does not trust what an idle instance saw minutes ago", async () => {
    expect(await role()).toBe("primary");
    primary = down;
    vi.advanceTimersByTime(STALE_MS + 1);
    expect(await role()).toBe("fallback");
  });

  it("treats an unhealthy answer as down", async () => {
    primary = async () => new Response("no", { status: 503 });
    expect(await role()).toBe("fallback");
  });

  it("ignores a failed check that was frozen half way", async () => {
    expect(await role()).toBe("primary");
    vi.advanceTimersByTime(RECHECK_UP_MS + 1);
    primary = async () => {
      vi.advanceTimersByTime(10 * 60_000);
      throw new Error("aborted");
    };
    await recheck();
    primary = async () => new Response("ok");
    expect(await role()).toBe("primary");
  });
});

describe("fetchBackend", () => {
  it("repeats a read on the standby when the primary dies, then stays there", async () => {
    expect(await (await fetchBackend("/api/me")).text()).toBe("primary");
    primary = down;
    expect(await (await fetchBackend("/api/me")).text()).toBe("standby");
    calls.length = 0;
    await fetchBackend("/api/me");
    expect(calls).toEqual([`${FALLBACK}/api/me`]);
  });

  /** A primary whose health check answers `health` and whose other calls hang until aborted. */
  const hanging = (health: () => Promise<Response>) => (url: string, init?: RequestInit) =>
    url.endsWith("/api/health")
      ? health()
      : new Promise<Response>((_, reject) =>
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))),
        );

  it("does not wait for the health check of a new or idle instance", async () => {
    primary = (url) =>
      url.endsWith("/api/health") ? new Promise(() => {}) : Promise.resolve(new Response("fast"));
    expect(await (await fetchBackend("/api/me")).text()).toBe("fast");
    resetBackendPool();
    primary = async () => new Response("primary");
    await pickBackend();
    vi.advanceTimersByTime(STALE_MS + 1);
    primary = (url) =>
      url.endsWith("/api/health") ? new Promise(() => {}) : Promise.resolve(new Response("fast"));
    expect(await (await fetchBackend("/api/me")).text()).toBe("fast");
  });

  it("drops a hanging read as soon as the check finds the primary down", async () => {
    primary = hanging(async () => new Response("no", { status: 503 }));
    expect(await (await fetchBackend("/api/me")).text()).toBe("standby");
    expect(await role()).toBe("fallback");
  });

  it("does not cut an answer that came before the check found the primary down", async () => {
    let fail = () => {};
    let signal: AbortSignal | null | undefined;
    primary = (url, init) => {
      if (url.endsWith("/api/health"))
        return new Promise((resolve) => {
          fail = () => resolve(new Response("no", { status: 503 }));
        });
      signal = init?.signal;
      return Promise.resolve(new Response("primary"));
    };
    const work: Promise<unknown>[] = [];
    const res = await fetchBackend("/api/me", {}, (p) => work.push(p));
    fail();
    await Promise.all(work);
    expect(signal?.aborted).toBe(false);
    expect(await res.text()).toBe("primary");
  });

  it("repeats a read after a gateway error", async () => {
    await pickBackend();
    primary = async () => new Response("bad", { status: 502 });
    expect(await (await fetchBackend("/api/me")).text()).toBe("standby");
  });

  it("passes other errors through", async () => {
    await pickBackend();
    primary = async () => new Response("no", { status: 404 });
    expect((await fetchBackend("/api/x")).status).toBe(404);
  });
});
