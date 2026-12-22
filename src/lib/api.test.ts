import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

const answers: Response[] = [];
const fetched = vi.fn(async () => answers.shift()!);
const hostError = () => new Response("<html>Service Suspended</html>", { status: 503 });

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 200 });
  answers.length = 0;
  fetched.mockClear();
  vi.stubGlobal("fetch", fetched);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("api", () => {
  it("repeats a read once when the backend host is down", async () => {
    answers.push(hostError(), Response.json({ items: [1] }));
    expect(await api("/prompts")).toEqual({ items: [1] });
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second gateway error, with an ApiError for an HTML page too", async () => {
    answers.push(hostError(), hostError());
    await expect(api("/prompts")).rejects.toMatchObject({ status: 503, code: "INTERNAL" });
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("never repeats a write", async () => {
    answers.push(hostError());
    await expect(api("/prompts", { body: {} })).rejects.toMatchObject({ status: 503 });
    expect(fetched).toHaveBeenCalledTimes(1);
  });
});
