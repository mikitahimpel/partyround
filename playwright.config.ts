import { defineConfig, devices } from "@playwright/test";

// E2E suite — happy-path multiplayer scenarios that drive the real WebSocket sync between
// host and attendee browser contexts. Requires a fully-running local stack (`pnpm dev`),
// which spins up Cloudflare Workers, Durable Objects, D1, and the SvelteKit app together.
//
// Run locally:
//   pnpm dev                # in one terminal
//   pnpm test:e2e           # in another
//
// Or let Playwright spawn the server itself:
//   pnpm test:e2e
// (the webServer block below will start `pnpm dev` and wait for it.)

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 5173);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.e2e\.ts$/,
  fullyParallel: false, // multiplayer scenarios share lobby state via DOs — serialize
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_SKIP_WEB_SERVER
    ? undefined
    : {
        command: "pnpm dev",
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        stdout: "pipe",
        stderr: "pipe",
      },
});
