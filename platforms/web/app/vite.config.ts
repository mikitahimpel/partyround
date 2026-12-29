import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { defineConfig } from "vite";
import { paraglideOptions } from "./paraglide.config.js";

const apiOrigin = process.env.PARTYROUND_API_ORIGIN;

// How often an open tab asks whether a new build is out: a minute is soon enough after a deploy.
const VERSION_POLL_MS = 60_000;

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
      // A tab left open across a deploy learns about the new build, so its next navigation
      // loads it and the layout can offer a reload.
      version: { pollInterval: VERSION_POLL_MS },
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
