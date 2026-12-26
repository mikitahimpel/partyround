import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { defineConfig } from "vite";

const apiOrigin = process.env.PARTYROUND_API_ORIGIN;

export default defineConfig({
  plugins: [
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/lib/paraglide",
      strategy: ["url", "cookie", "baseLocale"],
      urlPatterns: [
        {
          pattern: "/:path(.*)?",
          localized: [
            ["ru", "/ru/:path(.*)?"],
            ["en", "/:path(.*)?"],
          ],
        },
      ],
    }),
    sveltekit({
      adapter: adapter(),
      alias: { $lib: "src/lib" },
      preprocess: vitePreprocess(),
    }),
  ],
  build: {
    rolldownOptions: {
      checks: {
        pluginTimings: false,
      },
    },
  },
  server: apiOrigin
    ? {
        proxy: {
          "/api": {
            target: apiOrigin,
            changeOrigin: true,
            ws: true,
            rewrite: (path) => path.replace(/^\/api(?=\/|$)/, "") || "/",
          },
        },
      }
    : undefined,
});
