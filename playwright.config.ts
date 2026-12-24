import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3000;
// E2E needs the backend. Point BACKEND_DIR at a checkout of the backend repo (default: ../../backend,
// the Montakun workspace layout) and Playwright starts it with dev sign-in, in-memory PGlite (migrated
// and seeded at start) and local uploads. Or run it yourself on :4000 with AUTH_MODE=dev.
const backendDir = process.env.BACKEND_DIR ?? "../../backend";
const uploadDir = join(tmpdir(), "montakun-e2e-uploads");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    // Returning visitors: the guided tour of a first visit has its own spec (tour.spec.ts).
    storageState: {
      cookies: [],
      origins: [
        { origin: `http://localhost:${PORT}`, localStorage: [{ name: "mtk-tour", value: "1" }] },
      ],
    },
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
            env: {
              PORT: "4000",
              AUTH_MODE: "dev",
              DATABASE_URL: "",
              PGLITE_DATA_DIR: "",
              UPLOAD_DIR: uploadDir,
              CRON_SECRET: "e2e-cron-secret-0000",
            },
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
