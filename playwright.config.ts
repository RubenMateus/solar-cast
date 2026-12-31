import { defineConfig, devices } from "@playwright/test";

const APP = "http://localhost:3100";
const FAKES = "http://localhost:3101";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: APP,
    locale: "en-GB",
    timezoneId: "Europe/Lisbon",
    // The loading screen would come between a test and its page. loading.spec.ts turns it on.
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"] },
  ],
  webServer: [
    { command: "node e2e/fake-services.mts", url: `${FAKES}/health` },
    {
      command: "npm run build && npm start -- --port 3100",
      url: `${APP}/login`,
      timeout: 180_000,
      // These win over .env.local, so the tests can never reach the real database.
      env: {
        SUPABASE_URL: FAKES,
        SUPABASE_PUBLISHABLE_KEY: "fake-key",
        // A new address each run, because Next.js keeps weather it fetched in earlier runs.
        OPEN_METEO_URL: `${FAKES}/weather/${Date.now()}`,
      },
    },
  ],
});
