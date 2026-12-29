import type { RequestHandler } from "./$types";
import { baseLocale, locales, localizeHref } from "$lib/paraglide/runtime";

const routes = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/online-party-games", priority: "0.9", changefreq: "weekly" },
  { path: "/who-am-i-game-online", priority: "0.8", changefreq: "weekly" },
  { path: "/quiz-game-with-friends", priority: "0.8", changefreq: "weekly" },
  { path: "/category-quiz-game", priority: "0.8", changefreq: "weekly" },
  { path: "/signal-word-game", priority: "0.8", changefreq: "weekly" },
  { path: "/privacy", priority: "0.2", changefreq: "yearly" },
  { path: "/terms", priority: "0.2", changefreq: "yearly" },
] as const;

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export const GET: RequestHandler = ({ url }) => {
  const entries = routes.flatMap((route) =>
    locales.map((locale) => {
      const localized = localizeHref(route.path, { locale });
      const loc = new URL(localized, url.origin).toString();
      const alternates = locales
        .map((altLocale) => {
          const altPath = localizeHref(route.path, { locale: altLocale });
          const altUrl = new URL(altPath, url.origin).toString();
          return `    <xhtml:link rel="alternate" hreflang="${altLocale}" href="${escapeXml(altUrl)}" />`;
        })
        .join("\n");
      const xDefaultUrl = new URL(
        localizeHref(route.path, { locale: baseLocale }),
        url.origin,
      ).toString();
      const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(xDefaultUrl)}" />`;
      return `  <url>
    <loc>${escapeXml(loc)}</loc>
${alternates}
${xDefault}
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`;
    }),
  );

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "cache-control": "max-age=3600",
      "content-type": "application/xml; charset=utf-8",
    },
  });
};
