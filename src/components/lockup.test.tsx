// @vitest-environment jsdom
import { Lockup } from "@montakun/ui";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

afterEach(cleanup);

it("compact Lockup hides the serial line on phones as its own class", () => {
  render(<Lockup product="PROMPTS" serial="#482" compact />);
  const classes = screen.getByText(/PROMPTS/).className.split(/\s+/);
  expect(classes).toContain("max-sm:hidden");
  expect(classes).toContain("tracking-[0.12em]");
});

it("full Lockup keeps the serial line everywhere", () => {
  render(<Lockup product="PROMPTS" serial="#482" />);
  expect(screen.getByText(/PROMPTS/).className).not.toContain("max-sm:hidden");
});
