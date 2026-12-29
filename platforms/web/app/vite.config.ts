import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { defineConfig } from "vite";
import { paraglideOptions } from "./paraglide.config.js";

const apiOrigin = process.env.PARTYROUND_API_ORIGIN;

export default defineConfig({
  plugins: [
    paraglideVitePlugin(paraglideOptions),
    sveltekit({
      adapter: adapter(),
      alias: { $lib: "src/lib" },
      preprocess: vitePreprocess(),
      // SvelteKit refuses form-encoded POSTs without a same-site Origin. The app has no form
      // actions; its only mutating routes proxy /api, where OAuth clients (MCP) post the token
      // endpoint form-encoded and without an Origin. The API guards itself: better-auth checks
      // trusted origins and session cookies are SameSite=Lax. Adding a form action means
      // restoring this check.
      csrf: { trustedOrigins: ["*"] },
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
