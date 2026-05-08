import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  resolve: {
    alias: [
      {
        find: "node:fs/promises",
        replacement: fileURLToPath(
          new URL("./src/lib/server/shims/node-fs-promises.ts", import.meta.url),
        ),
      },
      {
        find: "node:fs",
        replacement: fileURLToPath(new URL("./src/lib/server/shims/node-fs.ts", import.meta.url)),
      },
    ],
  },
  build: {
    rolldownOptions: {
      checks: {
        pluginTimings: false,
      },
    },
  },
});
