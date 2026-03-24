import { defineConfig } from "vite-plus";

export default defineConfig({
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
