import { gameCatalog } from "$lib/modules/game-catalog";

export interface SitemapRoute {
  readonly path: string;
  readonly priority: string;
  readonly changefreq: "weekly" | "monthly" | "yearly";
}

const GAME_PAGE_PRIORITY = "0.8";

/** The public pages in the sitemap, each game's page among them. */
export const sitemapRoutes = (): ReadonlyArray<SitemapRoute> => [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/online-party-games", priority: "0.9", changefreq: "weekly" },
  ...gameCatalog.map((game): SitemapRoute => ({
    path: game.page,
    priority: GAME_PAGE_PRIORITY,
    changefreq: "weekly",
  })),
  { path: "/claude", priority: "0.6", changefreq: "monthly" },
  { path: "/privacy", priority: "0.2", changefreq: "yearly" },
  { path: "/terms", priority: "0.2", changefreq: "yearly" },
];
