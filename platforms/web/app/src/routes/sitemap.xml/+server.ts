import type { RequestHandler } from "./$types";
import { sitemapRoutes } from "$lib/modules/landing";
import { seoUrls } from "$lib/components/seo-urls";
import { locales } from "$lib/paraglide/runtime";

const routes = sitemapRoutes();

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export const GET: RequestHandler = ({ url }) => {
  const entries = routes.flatMap((route) =>
    locales.map((locale) => {
      const urls = seoUrls(route.path, locale, url.origin);
      const alternates = urls.alternates
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${alt.locale}" href="${escapeXml(alt.href)}" />`,
        )
        .join("\n");
      const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(urls.xDefault)}" />`;
      return `  <url>
    <loc>${escapeXml(urls.canonical)}</loc>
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
