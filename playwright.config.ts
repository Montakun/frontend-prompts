import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3000;
// E2E needs the backend. Point BACKEND_DIR at a checkout of Montakun/backend (default: ../../backend,
// the Montaku workspace layout) and Playwright starts it in mock mode, or run it yourself on :4000.
const backendDir = process.env.BACKEND_DIR ?? "../../backend";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    // Optional: reuse a Chromium you already have instead of `playwright install`.
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    ...(existsSync(`${backendDir}/package.json`)
      ? [
          {
            command: `pnpm --dir ${backendDir} start`,
            url: "http://localhost:4000/api/health",
            reuseExistingServer: !process.env.CI,
            env: { DATA_SOURCE: "mock", PORT: "4000" },
          },
        ]
      : []),
    {
      // CI builds first, then serves the production build; locally reuse `pnpm dev`.
      command: process.env.CI ? "pnpm start" : "pnpm dev",
      port: PORT,
      reuseExistingServer: !process.env.CI,
      env: { BACKEND_URL: "http://localhost:4000" },
    },
  ],
});
