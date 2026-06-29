import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      check: { command: "vp check" },
      typecheck: {
        command: [
          "apps/web/node_modules/.bin/svelte-check --tsconfig apps/web/tsconfig.json",
          "packages/shared/schema/node_modules/.bin/tsc -p packages/shared/schema/tsconfig.json --noEmit",
          "packages/server/db/node_modules/.bin/tsc -p packages/server/db/tsconfig.json --noEmit",
          "apps/server/node_modules/.bin/tsc -p apps/server/tsconfig.json --noEmit",
        ].join(" && "),
      },
      test: { command: "vp test" },
      build: {
        command: "pnpm -r build",
        env: ["NODE_ENV"],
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
      "apps/web/vitest.config.ts",
    ],
  },
  fmt: {
    ignorePatterns: [
      "dist/**",
      "**/node_modules/**",
      "**/.svelte-kit/**",
      "**/.wrangler/**",
      "pnpm-lock.yaml",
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
