/**
 * Every page the audit opens. Game phases come from the `/dev/room` previews (fixtures, one per
 * phase, listed by the `/dev/room` index); the app's own pages run on real data from the
 * playtest stage (a signed-in host, a pack, a night, a lobby with guests and a Board game in
 * play).
 */

export interface StageData {
  readonly apiOrigin: string;
  readonly host: { readonly email: string; readonly password: string };
  readonly packId: string;
  readonly nightId: string;
  readonly lobbyCode: string;
  readonly gameCode: string;
}

export interface AuditRoute {
  /** Stable name in the report and the baseline. */
  readonly id: string;
  readonly path: string;
  /** Opened signed in as the stage's host. */
  readonly signedIn: boolean;
  /** The language comes from the cookie, not a `/ru` prefix (app and room pages). */
  readonly cookieLocale: boolean;
}

/**
 * What of a skeleton must match the page it turns into: `main`'s columns (how many, x and width;
 * heights may differ where the number of items is unknown), the room's header band (x and
 * width), and the first list row or library tile (x, width and height).
 */
export type SkeletonPart = "columns" | "band" | "firstRow" | "firstTile";

/** A skeleton and the page it stands in for. */
export interface SkeletonPair {
  readonly skeleton: string;
  readonly loaded: string;
  readonly parts: ReadonlyArray<SkeletonPart>;
}

const PUBLIC_PAGES = [
  "/",
  "/online-party-games",
  "/quiz-game-with-friends",
  "/who-am-i-game-online",
  "/category-quiz-game",
  "/privacy",
  "/terms",
  "/login",
  "/login/forgot",
  "/login/verified",
  "/signup",
];

const DASHBOARD_STATES = ["loading", "error", "empty", "rooms"];

const page = (id: string, path: string): AuditRoute => ({
  id,
  path,
  signedIn: false,
  cookieLocale: false,
});

const appPage = (id: string, path: string): AuditRoute => ({
  id,
  path,
  signedIn: true,
  cookieLocale: true,
});

/** `previews` are the `/dev/room/<screen>` ids, read from the `/dev/room` index. */
export const routesFor = (
  stage: StageData,
  previews: ReadonlyArray<string>,
): ReadonlyArray<AuditRoute> => [
  ...PUBLIC_PAGES.map((path) => page(path === "/" ? "landing" : path.slice(1), path)),
  page("dev/design", "/dev/design"),
  page("dev/library", "/dev/library"),
  page("dev/library/loading", "/dev/library?state=loading"),
  page("dev/room/create", "/dev/room/create"),
  ...DASHBOARD_STATES.map((state) =>
    page(`dev/dashboard/${state}`, `/dev/dashboard?state=${state}`),
  ),
  ...previews.map((screen) => page(`dev/room/${screen}`, `/dev/room/${screen}`)),
  { id: "join", path: `/join/${stage.lobbyCode}`, signedIn: false, cookieLocale: true },
  appPage("app/dashboard", "/app/dashboard"),
  appPage("app/library", "/app/library"),
  appPage("app/library/pack", `/app/library/${stage.packId}`),
  appPage("app/library/new", "/app/library/new"),
  appPage("app/nights", "/app/nights"),
  appPage("app/nights/night", `/app/nights/${stage.nightId}`),
  appPage("app/nights/new", "/app/nights/new"),
  appPage("app/account", "/app/account"),
  appPage("app/room/create", "/app/room/create"),
  appPage("app/room/lobby", `/app/room/${stage.lobbyCode}`),
  appPage("app/room/board", `/app/room/${stage.gameCode}`),
  appPage("app/link-tv", "/app/link-tv"),
  appPage("app/pair", "/app/pair"),
];

export const SKELETON_PAIRS: ReadonlyArray<SkeletonPair> = [
  { skeleton: "dev/room/loading", loaded: "dev/room/lobby-host", parts: ["columns", "band"] },
  {
    skeleton: "dev/room/loading-game",
    loaded: "dev/room/quiz-single",
    parts: ["columns", "band"],
  },
  { skeleton: "dev/dashboard/loading", loaded: "dev/dashboard/rooms", parts: ["firstRow"] },
  { skeleton: "dev/library/loading", loaded: "dev/library", parts: ["firstTile"] },
];

export const LOCALES = ["en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** Phones (touch, coarse pointer) and a desktop window. */
export const PHONE_WIDTHS = [360, 390, 430] as const;
export const DESKTOP_WIDTH = 1440;
export const PHONE_HEIGHT = 844;
export const DESKTOP_HEIGHT = 900;

/** The address of a route in a language. */
export const pathIn = (route: AuditRoute, locale: Locale): string =>
  locale === "en" || route.cookieLocale
    ? route.path
    : `/${locale}${route.path === "/" ? "" : route.path}`;

/** Routes whose id contains one of the filters; all of them with none. */
export const selectRoutes = (
  routes: ReadonlyArray<AuditRoute>,
  filters: ReadonlyArray<string>,
): ReadonlyArray<AuditRoute> =>
  filters.length === 0
    ? routes
    : routes.filter((route) => filters.some((filter) => route.id.includes(filter)));
