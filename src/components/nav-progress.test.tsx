// @vitest-environment jsdom
/* eslint-disable @next/next/no-html-link-for-pages -- plain anchors stand in for next/link here */
import { Button } from "@montakun/ui";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

let pathname = "/en";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(),
}));

const { NavProgress } = await import("./nav-progress");

afterEach(cleanup);

describe("Button pending", () => {
  it("shows busy, blocks clicks, and keeps its label", () => {
    const onClick = vi.fn();
    render(
      <Button pending onClick={onClick}>
        Save
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Save" });
    expect(b).toHaveProperty("disabled", true);
    expect(b.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("NavProgress", () => {
  const bar = (c: HTMLElement) => c.querySelector(".nav-progress")!;

  it("marks the clicked link busy until the URL changes", () => {
    const { container, rerender } = render(
      <>
        <NavProgress />
        <a href="/en/leaderboard" onClick={(e) => e.preventDefault()}>
          Leaderboard
        </a>
      </>,
    );
    const link = screen.getByRole("link", { name: "Leaderboard" });
    fireEvent.click(link);
    expect(link.getAttribute("aria-busy")).toBe("true");
    expect(bar(container).getAttribute("data-state")).toBe("loading");

    pathname = "/en/leaderboard";
    act(() => rerender(<NavProgress />));
    expect(link.hasAttribute("aria-busy")).toBe(false);
    expect(bar(container).getAttribute("data-state")).toBe("done");
  });

  it("ignores new-tab clicks and links to other sites", () => {
    const { container } = render(
      <>
        <NavProgress />
        <a href="https://example.com/" onClick={(e) => e.preventDefault()}>
          out
        </a>
        <a href="/en/skills" onClick={(e) => e.preventDefault()}>
          skills
        </a>
      </>,
    );
    fireEvent.click(screen.getByRole("link", { name: "out" }));
    fireEvent.click(screen.getByRole("link", { name: "skills" }), { metaKey: true });
    expect(bar(container).getAttribute("data-state")).toBe("idle");
  });
});
