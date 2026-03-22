import { defineConfig } from "vite-plus";

export default defineConfig({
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
