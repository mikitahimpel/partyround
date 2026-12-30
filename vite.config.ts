import { defineConfig } from "vite-plus";

// Vite+ swaps `vitest` for its own copy only in transformed code, so @effect/vitest is inlined to
// register its tests with the runner that is actually running.
const EFFECT_VITEST_INLINE = ["@effect/vitest"];

export default defineConfig({
  run: {
    tasks: {
      check: {
        command:
          "vp check && node tools/dependency-rules/src/main.ts && node tools/style-lint/src/main.ts",
      },
      typecheck: {
        // Every workspace package with a typecheck script, one at a time.
        command: "pnpm -r --workspace-concurrency=1 run typecheck",
      },
      test: { command: "vp test" },
      build: {
        command: "pnpm -r build",
        cache: { env: ["NODE_ENV"] },
      },
    },
  },
  test: {
    projects: [
      {
        test: {
          name: "server",
          include: [
            "server/*/src/**/*.test.ts",
            "server/*/*/src/**/*.test.ts",
            "platforms/cloudflare/worker/src/**/*.test.ts",
          ],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "deploy",
          include: ["platforms/cloudflare/deploy/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "protocol",
          include: ["contracts/protocol/*/src/**/*.test.ts", "contracts/schema/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "games",
          include: ["games/*/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "display",
          include: ["client/display/*/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "tv",
          include: ["platforms/tvos/app/src/**/*.test.ts", "platforms/tvos/ui/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "client",
          include: ["client/session/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "design-tokens",
          include: ["contracts/tokens/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "tools",
          include: ["tools/*/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "visual-audit",
          include: ["platforms/web/visual-audit/src/**/*.test.ts"],
        },
      },
      "platforms/web/app/vitest.config.ts",
      "platforms/web/ui/vitest.config.ts",
      "platforms/web/atom-svelte/vitest.config.ts",
    ],
  },
  fmt: {
    ignorePatterns: [
      "dist/**",
      "**/node_modules/**",
      "**/.svelte-kit/**",
      "**/.wrangler/**",
      "platforms/tvos/app/ios/**",
      "platforms/tvos/app/dist/**",
      "platforms/tvos/app/.expo/**",
      "pnpm-lock.yaml",
      "contracts/tokens/css/tokens.css",
      // vite-plus 1 started formatting Svelte markup, and its rewrap adds visible whitespace.
      "**/*.svelte",
    ],
    semi: true,
    singleQuote: false,
  },
  lint: {
    ignorePatterns: [
      "dist/**",
      "**/node_modules/**",
      "**/.svelte-kit/**",
      "**/.wrangler/**",
      "platforms/tvos/app/ios/**",
      "platforms/tvos/app/dist/**",
      "platforms/tvos/app/.expo/**",
    ],
    rules: {
      "no-console": ["warn", { allow: ["error", "warn"] }],
    },
  },
});
