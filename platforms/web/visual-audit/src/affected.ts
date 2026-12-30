/**
 * Which audit routes a set of changed files can reach, for running the audit locally on a
 * change instead of on every page. A change to the design system, the tokens, the app shell or
 * the audit itself reaches everything.
 */

const EVERYTHING: ReadonlyArray<RegExp> = [
  /^contracts\/tokens\//,
  /^platforms\/web\/ui\//,
  /^platforms\/web\/visual-audit\//,
  /^platforms\/web\/app\/src\/(?:app\.css|app\.html|hooks\.[a-z]+\.ts|routes\/\+layout)/,
  /^platforms\/web\/app\/src\/lib\/components\//,
  /^platforms\/web\/app\/src\/lib\/modules\/(?:theme|room)\//,
  /^platforms\/web\/app\/messages\//,
];

// A module folder in the app, and the route ids it shows on.
const MODULE_ROUTES: ReadonlyArray<readonly [RegExp, ReadonlyArray<string>]> = [
  [/modules\/game\/quiz\//, ["dev/room/quiz", "app/room"]],
  [/modules\/game\/board\//, ["dev/room/board", "app/room/board"]],
  [/modules\/game\/who-am-i\//, ["dev/room/whoami", "app/room/lobby"]],
  [/modules\/game\/core\//, ["dev/room", "app/room"]],
  [/modules\/dev-preview\//, ["dev/room"]],
  [/modules\/dashboard\//, ["dashboard"]],
  [/modules\/library\//, ["library", "nights"]],
  [
    /modules\/landing\//,
    ["landing", "online-party-games", "quiz-game", "who-am-i-game", "category"],
  ],
  [/modules\/auth\//, ["login", "signup"]],
  [/modules\/account\//, ["app/account"]],
  [/modules\/display\//, ["app/link-tv", "app/pair", "app/room"]],
  [/modules\/design-catalog\//, ["dev/design"]],
  [/modules\/command-palette\//, ["app/dashboard"]],
];

const ROUTE_FILE = /^platforms\/web\/app\/src\/routes\/(.*?)\/?\+[a-z.]+$/;

/** Route-id filters for `selectRoutes`: `null` for all routes, `[]` for none. */
export const affectedFilters = (changed: ReadonlyArray<string>): ReadonlyArray<string> | null => {
  if (changed.some((file) => EVERYTHING.some((pattern) => pattern.test(file)))) {
    return null;
  }
  const filters = new Set<string>();
  for (const file of changed) {
    for (const [pattern, routes] of MODULE_ROUTES) {
      if (pattern.test(file)) routes.forEach((route) => filters.add(route));
    }
    const route = ROUTE_FILE.exec(file);
    if (route !== null) {
      // `app/room/[roomCode]` reaches every room page; `+page` at the root is the landing.
      const id = route[1]!.replace(/\/?\[[^\]]+\].*$/, "");
      filters.add(id === "" ? "landing" : id);
    }
  }
  return [...filters];
};
