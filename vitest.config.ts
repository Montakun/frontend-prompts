import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig keeps JSX for Next; tests compile it with the automatic runtime.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Component tests opt into jsdom with `// @vitest-environment jsdom` at the top of the file.
  test: { include: ["src/**/*.test.{ts,tsx}"], environment: "node" },
});
