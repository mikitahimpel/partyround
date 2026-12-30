import { defineConfig } from "vitest/config";

// Booting workerd and bundling the Worker takes a while on a cold machine.
const BOOT_TIMEOUT_MS = 180_000;
// A whole game, with a Board question's reading pauses and a quiz question's clock.
const GAME_TIMEOUT_MS = 90_000;

// Not a project of the root workspace: `vp test` leaves these out, and CI runs them in their own
// job when a change can reach a game (.github/workflows/playtest.yml).
export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: "playtest",
    include: ["src/**/*.test.ts"],
    exclude: ["src/production.test.ts"],
    globalSetup: ["./src/local-worker.setup.ts"],
    hookTimeout: BOOT_TIMEOUT_MS,
    testTimeout: GAME_TIMEOUT_MS,
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});
