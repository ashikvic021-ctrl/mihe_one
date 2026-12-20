import { defineConfig } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3210);

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "off",
    // Optional: point at a pre-installed Chromium instead of running `npx playwright install`.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    // A fresh synthetic database for every run (old .data/e2e-* folders can be deleted at any time).
    command: `DATA_DIR=.data/e2e-${Date.now()} DEMO_SIGN_IN=true SESSION_SECRET=e2e-only-secret-e2e-only-secret-123456 PORT=${port} npx next start`,
    url: `http://localhost:${port}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
