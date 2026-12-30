import { defineConfig } from "vitest/config";

// Three questions over the internet, with a guest dropping out and back.
const GAME_TIMEOUT_MS = 120_000;

// The post-deploy playtest against the live site; run with `pnpm --filter
// @partyround/cloudflare-playtest prod` and the variables in docs/operations.md.
export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: "playtest-production",
    include: ["src/production.test.ts"],
    testTimeout: GAME_TIMEOUT_MS,
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});
