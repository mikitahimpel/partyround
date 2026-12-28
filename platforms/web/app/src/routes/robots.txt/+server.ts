import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ url }) =>
  new Response(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /api/",
      "Disallow: /app/",
      "Disallow: /join/",
      "Disallow: /login",
      "Disallow: /signup",
      "",
      `Sitemap: ${url.origin}/sitemap.xml`,
      "",
    ].join("\n"),
    {
      headers: {
        "cache-control": "max-age=3600",
        "content-type": "text/plain; charset=utf-8",
      },
    },
  );
