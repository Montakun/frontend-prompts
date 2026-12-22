import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [prefix + k] : keys(v, `${prefix}${k}.`),
  );
}

const enKeys = new Set(keys(en as unknown as Tree));

const files = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
  .map((f) => join("src", f));

/**
 * Keys that `t("key")` or `t(`prefix_${x}`)` asks for and no namespace named in the file has.
 * Any namespace of the file counts, because translators often come out of a Promise.all.
 */
function missingKeys(source: string): string[] {
  // legal-page.tsx takes its namespace as a prop.
  if (/(?:useTranslations|getTranslations)\([a-z]/.test(source)) return [];
  const namespaces = [
    ...source.matchAll(
      /(?:useTranslations|getTranslations)\(\s*(?:"([\w.]+)"|\{[^}]*namespace: "([\w.]+)")/g,
    ),
  ].map((m) => `${m[1] ?? m[2]}.`);
  if (!namespaces.length) return [];
  const missing: string[] = [];
  for (const [, exact, prefix] of source.matchAll(
    /(?<![\w.])t[A-Z]?(?:\.rich)?\(\s*(?:"([\w.]+)"|`([\w.]+)\$\{)/g,
  )) {
    const found = namespaces.some((ns) =>
      exact ? enKeys.has(ns + exact) : [...enKeys].some((k) => k.startsWith(`${ns}${prefix}`)),
    );
    if (!found) missing.push(exact ?? `${prefix}*`);
  }
  return missing;
}

describe("message keys", () => {
  it("has a text for every key the components ask for", () => {
    const missing = files.flatMap((f) =>
      missingKeys(readFileSync(f, "utf8")).map((key) => `${f}: ${key}`),
    );
    expect(missing).toEqual([]);
  });
});
