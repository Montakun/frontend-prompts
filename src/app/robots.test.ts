import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
import robots from "./robots";

const rules = robots().rules as { disallow: string[] };
/** Google's matching: a prefix, where * is any text. */
const blocked = (path: string) =>
  rules.disallow.some((d) =>
    new RegExp("^" + d.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")).test(path),
  );

test("search and combined filters, which never end, are closed to crawlers", () => {
  expect(blocked("/vi/search?model=Claude&q=coding")).toBe(true);
  expect(blocked("/en/search")).toBe(true);
  expect(blocked("/en?model=Claude&model=Sora")).toBe(true);
  expect(blocked("/en?utm_source=x&kind=video")).toBe(true);
  expect(blocked("/en/skills?type=agent")).toBe(true);
});

test("pages people share and search engines should list stay open", () => {
  for (const path of [
    "/en",
    "/vi",
    "/en?utm_source=facebook",
    "/en?fbclid=1",
    "/vi/p/a-prompt",
    "/en/skills",
    "/en/blog",
    "/_next/image?url=%2Fseed%2Fa.jpg&w=640&q=75",
  ])
    expect(blocked(path), path).toBe(false);
});
