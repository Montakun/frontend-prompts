import { expect, it } from "vitest";
import { numberIn } from "./search-number";

it("reads a prompt number, with or without the #", () => {
  expect(numberIn("#600")).toBe(600);
  expect(numberIn(" 600 ")).toBe(600);
  expect(numberIn("# 7")).toBe(7);
  expect(numberIn("#")).toBeNull();
  expect(numberIn("gpt 5")).toBeNull();
});
