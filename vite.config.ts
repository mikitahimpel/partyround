import { defineConfig } from "vite-plus";

// Vite+ swaps `vitest` for its own copy only in transformed code, so @effect/vitest is inlined to
// register its tests with the runner that is actually running.
const EFFECT_VITEST_INLINE = ["@effect/vitest"];

export default defineConfig({
  run: {
    tasks: {
      check: { command: "vp check" },
      typecheck: {
        command: [
          "pnpm --dir apps/web run typecheck",
          "pnpm --dir packages/shared/schema run typecheck",
          "pnpm --dir packages/shared/protocol run typecheck",
          "pnpm --dir packages/shared/design-tokens run typecheck",
          "pnpm --dir packages/web/ui run typecheck",
          "pnpm --dir packages/server/db run typecheck",
          "pnpm --dir packages/games/core run typecheck",
          "pnpm --dir packages/games/who-am-i run typecheck",
          "pnpm --dir packages/games/quiz run typecheck",
          "pnpm --dir packages/games/signal run typecheck",
          "pnpm --dir packages/games/registry run typecheck",
          "pnpm --dir packages/client/session run typecheck",
          "pnpm --dir packages/client/atom-svelte run typecheck",
          "pnpm --dir apps/server run typecheck",
          "pnpm --dir packages/display/model run typecheck",
          "pnpm --dir packages/games/who-am-i/display run typecheck",
          "pnpm --dir packages/games/quiz/display run typecheck",
          "pnpm --dir packages/games/signal/display run typecheck",
          "pnpm --dir packages/display/screen run typecheck",
          "pnpm --dir packages/tv/ui run typecheck",
          "pnpm --dir packages/games/who-am-i/tv run typecheck",
          "pnpm --dir packages/games/quiz/tv run typecheck",
          "pnpm --dir packages/games/signal/tv run typecheck",
          "pnpm --dir apps/tv run typecheck",
        ].join(" && "),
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
          include: ["apps/server/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "protocol",
          include: [
            "packages/shared/protocol/src/**/*.test.ts",
            "packages/shared/schema/src/**/*.test.ts",
          ],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "games",
          include: ["packages/games/*/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "display",
          include: [
            "packages/display/*/src/**/*.test.ts",
            "packages/games/*/display/src/**/*.test.ts",
          ],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "tv",
          include: [
            "apps/tv/src/**/*.test.ts",
            "packages/tv/*/src/**/*.test.ts",
            "packages/games/*/tv/src/**/*.test.ts",
          ],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "client",
          include: ["packages/client/session/src/**/*.test.ts"],
          server: { deps: { inline: EFFECT_VITEST_INLINE } },
        },
      },
      {
        test: {
          name: "design-tokens",
          include: ["packages/shared/design-tokens/src/**/*.test.ts"],
        },
      },
      "apps/web/vitest.config.ts",
      "packages/web/ui/vitest.config.ts",
      "packages/client/atom-svelte/vitest.config.ts",
    ],
  },
  fmt: {
    ignorePatterns: [
      "dist/**",
      "**/node_modules/**",
      "**/.svelte-kit/**",
      "**/.wrangler/**",
      "apps/tv/ios/**",
      "apps/tv/dist/**",
      "apps/tv/.expo/**",
      "pnpm-lock.yaml",
      "packages/shared/design-tokens/css/tokens.css",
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
      "apps/tv/ios/**",
      "apps/tv/dist/**",
      "apps/tv/.expo/**",
    ],
    rules: {
      "no-console": ["warn", { allow: ["error", "warn"] }],
    },
  },
});
