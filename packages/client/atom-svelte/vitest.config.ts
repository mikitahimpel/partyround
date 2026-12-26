import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The root workspace runs this project; Svelte config and setup files resolve from here.
  root: import.meta.dirname,
  plugins: [svelte(), svelteTesting()],
  test: {
    name: "atom-svelte",
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./vitest-setup.ts"],
  },
});
