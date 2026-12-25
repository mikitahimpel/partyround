import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      check: { command: "vp check" },
      typecheck: {
        command: [
          "pnpm --dir apps/web run typecheck",
          "pnpm --dir packages/shared/schema run typecheck",
          "pnpm --dir packages/shared/design-tokens run typecheck",
          "pnpm --dir packages/web/ui run typecheck",
          "pnpm --dir packages/server/db run typecheck",
          "pnpm --dir apps/server run typecheck",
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
    ],
  },
  fmt: {
    ignorePatterns: [
      "dist/**",
      "**/node_modules/**",
      "**/.svelte-kit/**",
      "**/.wrangler/**",
      "pnpm-lock.yaml",
      "packages/shared/design-tokens/css/tokens.css",
      // vite-plus 1 started formatting Svelte markup, and its rewrap adds visible whitespace.
      "**/*.svelte",
    ],
    semi: true,
    singleQuote: false,
  },
  lint: {
    ignorePatterns: ["dist/**", "**/node_modules/**", "**/.svelte-kit/**", "**/.wrangler/**"],
    rules: {
      "no-console": ["warn", { allow: ["error", "warn"] }],
    },
  },
});
