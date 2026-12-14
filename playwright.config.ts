import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:4002";
const authPath = path.resolve("tests/e2e/.auth/admin.json");

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: {
    timeout: 12_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["json", { outputFile: "test-results/admin-e2e.json" }],
  ],
  outputDir: "test-results/artifacts",
  use: {
    baseURL,
    locale: "ru-RU",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "off",
    actionTimeout: 12_000,
    navigationTimeout: 20_000,
  },
  projects: [
    {
      name: "setup",
      testMatch: "**/setup/*.setup.ts",
      use: {
        ...devices["Desktop Chrome"],
        screenshot: "off",
        trace: "off",
        video: "off",
      },
    },
    {
      name: "admin",
      testMatch: "**/readonly/*.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "admin-write",
      testMatch: "**/write/*.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        // A one-time password might be visible in a creation dialog.
        screenshot: "off",
        trace: "off",
        video: "off",
      },
    },
  ],
  // No automatic webServer: the frontend can be on a laptop while the API
  // is on a different server. Start Vite and its API tunnel yourself.
});

export { authPath };
