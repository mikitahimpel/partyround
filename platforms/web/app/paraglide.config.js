// @ts-check
// One set of Paraglide options for the Vite plugin and for `pnpm paraglide:generate` (typecheck,
// prepare), so the runtime the tests and svelte-check see routes locales like the app does.

/** @type {import("@inlang/paraglide-js").CompilerOptions} */
export const paraglideOptions = {
  project: "./project.inlang",
  outdir: "./src/lib/paraglide",
  strategy: ["url", "cookie", "localStorage", "baseLocale"],
  // The signed-in app and the screens a room link opens are not indexed, and their links and
  // redirects carry no locale prefix, so the language chosen there lives in the cookie.
  routeStrategies: [
    { match: "/app/:path(.*)?", strategy: ["cookie", "localStorage", "baseLocale"] },
    { match: "/join/:path(.*)?", strategy: ["cookie", "localStorage", "baseLocale"] },
    { match: "/display/:path(.*)?", strategy: ["cookie", "localStorage", "baseLocale"] },
    { match: "/tv/:path(.*)?", strategy: ["cookie", "localStorage", "baseLocale"] },
  ],
  urlPatterns: [
    {
      pattern: "/:path(.*)?",
      localized: [
        ["ru", "/ru/:path(.*)?"],
        ["en", "/:path(.*)?"],
      ],
    },
  ],
};
