import { defineConfig, devices } from "@playwright/test";

const AUTH_PORT = "8766";

// The tests run their own copy of the app, on their own ports and database.
// Every setting is given here, so nothing comes from .env or reaches Supabase
const env = {
  API_PORT: "8765",
  WEB_PORT: "5765",
  API_RELOAD: "0",
  ACCOUNTABLE_ENV_FILE: "none",
  ACCOUNTABLE_DB: "data/e2e.db",
  DATABASE_URL: "",
  AUTH_PORT,
  SUPABASE_URL: `http://127.0.0.1:${AUTH_PORT}`,
  SUPABASE_PUBLISHABLE_KEY: "stand-in-publishable-key",
  TIME_ZONE: Intl.DateTimeFormat().resolvedOptions().timeZone,
};

export default defineConfig({
  testDir: "e2e",
  forbidOnly: true,
  // CI keeps an HTML report to download when a run fails
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  // One database is shared, so tests run one at a time
  workers: 1,
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    baseURL: `http://127.0.0.1:${env.WEB_PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    // Signs in once, and the other tests start from that session
    { name: "setup", testMatch: "auth.setup.ts" },
    { name: "app", dependencies: ["setup"], use: { storageState: "test-results/signed-in.json" } },
  ],
  webServer: [
    {
      command: "node scripts/auth-stub.js",
      url: `${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`,
      env,
      reuseExistingServer: false,
    },
    {
      command: "npm run seed && npm run dev:api",
      url: `http://127.0.0.1:${env.API_PORT}/api/health`,
      env,
      reuseExistingServer: false,
    },
    {
      // Vite allows a second server so the tests run while the app is open
      command: "npm run dev -w frontend -- --bypass-lock",
      url: `http://127.0.0.1:${env.WEB_PORT}`,
      env,
      reuseExistingServer: false,
    },
  ],
});
