import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";

export default defineConfig({
  root: import.meta.dirname,
  plugins: [svelte(), svelteTesting()],
  test: {
    name: "web",
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./vitest-setup.ts"],
    alias: {
      $lib: new URL("./src/lib", import.meta.url).pathname,
      "$app/state": new URL("./src/lib/__mocks__/app-state.ts", import.meta.url).pathname,
      "$app/navigation": new URL("./src/lib/__mocks__/app-navigation.ts", import.meta.url).pathname,
    },
  },
});
