import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      check: { command: "vp check" },
      typecheck: {
        command: [
          "pnpm --filter @partyround/web exec svelte-check --tsconfig ./tsconfig.json",
          "pnpm --filter @partyround/schema exec tsc -p tsconfig.json --noEmit",
          "pnpm --filter @partyround/db exec tsc -p tsconfig.json --noEmit",
          "pnpm --filter @partyround/server exec tsc -p tsconfig.json --noEmit",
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
