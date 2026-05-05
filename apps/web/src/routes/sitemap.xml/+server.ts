import type { RequestHandler } from "./$types";

const routes = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/online-party-games", priority: "0.9", changefreq: "weekly" },
  { path: "/who-am-i-game-online", priority: "0.8", changefreq: "weekly" },
  { path: "/quiz-game-with-friends", priority: "0.8", changefreq: "weekly" },
] as const;

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export const GET: RequestHandler = ({ url }) => {
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.map(
      (route) => `  <url>
    <loc>${escapeXml(new URL(route.path, url.origin).toString())}</loc>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`,
    ),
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
