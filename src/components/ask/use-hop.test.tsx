// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHop } from "./use-hop";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const after = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("useHop", () => {
  it("hops twice, rests, and hops again six seconds later", () => {
    const { result } = renderHook(() => useHop(true));
    expect(result.current).toBe("idle");
    const seen: string[] = [];
    after(900);
    for (const ms of [110, 260, 120, 130, 110, 260, 120, 130]) {
      seen.push(result.current);
      after(ms);
    }
    expect(seen).toEqual(["crouch", "jump", "land", "idle", "crouch", "jump", "land", "idle"]);
    after(5_999);
    expect(result.current).toBe("idle");
    after(1);
    expect(result.current).toBe("crouch");
  });

  it("stands still when inactive, and stops mid-hop", () => {
    const { result, rerender } = renderHook(({ on }) => useHop(on), {
      initialProps: { on: true },
    });
    after(1_100);
    expect(result.current).toBe("jump");
    rerender({ on: false });
    expect(result.current).toBe("idle");
    after(20_000);
    expect(result.current).toBe("idle");
  });
});
