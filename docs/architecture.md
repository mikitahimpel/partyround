# Architecture

This is the layout of the repository (#153). Screen primitives in `games/sdk` are the second step
of #153; until they land, each game's big-screen model lives in `client/display/games/<id>` and
its Apple TV view in `platforms/tvos/games/<id>`. [GAME_MODULES.md](GAME_MODULES.md) describes the
game contract.

The layout borrows the Linux kernel's ideas and keeps TS, JS and Effect names:

| Linux idea                                                  | Here                                                                                      |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Userspace and the kernel meet only at the syscall interface | `client/` and `server/` meet only at `contracts/`                                         |
| Portable core, everything machine-specific in `arch/`       | `server/`, `client/` and `games/` are platform-free; every platform lives in `platforms/` |
| Drivers implement one interface and register in one table   | Games implement `games/sdk` and register in `games/registry`                              |
| `MAINTAINERS`                                               | `.github/CODEOWNERS`                                                                      |

## Layout

Each line is a workspace package unless it ends in `/`. A package is named after its folder:
`server/room/live` is `@partyround/server-room`, its contract `@partyround/server-room-contract`.

```
contracts/                      declarations only: Schema, types, errors, tags; no Layer, no I/O
  schema                        ids, primitives, ImageRef                       @partyround/schema
  tokens                        design tokens: colour, type, space, motion; tokens.css
  protocol/http                 the HTTP vocabulary: status errors, strict payloads, field checks
  protocol/auth                 session, the Authentication middleware, connected apps, diagnostics
  protocol/room                 rooms and the AI endpoints that work on a room
  protocol/library              packs and game nights
  protocol/display              display pairing
  protocol/images               pictures
  protocol/api                  PartyRoundApi, every group assembled           @partyround/protocol

server/                         backend logic, no platform
  db                            Drizzle tables, the Database tag, D1 migrations, an in-memory db
  room/contract                 RoomService, RoomGateway, AiQuota, room errors, test fakes
  room/live                     RoomService over its repository; the room host: moves, timers, seats
  library/contract              PackService, GameNightService, RoomPlanService, PackPictures
  library/live                  packs, game nights, room plans, pack generation
  images/contract               ImageStore, ImageBucket, ImageGenerator, image errors
  images/live                   byte checks, the store, the URL fetcher, Gemini and placeholder
  ai/contract                   AiGateway and the shapes of its operations
  ai/live                       quiz, role, deck and cover generators over effect/ai
  display                       TV pairing
  auth                          AuthService tag, guest tokens, users, connected apps
  mcp                           MCP tools, resources and prompts over library and room

client/                         frontend logic, no UI framework
  session                       room connection and state on atoms, AtomHttpApi
  display/model                 boards, podium, clock, seats, palette, prop faces and assets
  display/screen                the big screen: TvScreen, live projection, demo, credentials
  display/games/<id>            each game's big-screen model (until screen primitives)

games/                          pure game packages: no I/O, no UI framework
  sdk                           GameDefinition, room lifecycle, protocol builders, pack content
  quiz  who-am-i  signal        rules, packs, rulebook, player views
  registry                      the one table of games                          @partyround/games

platforms/                      everything that touches a platform
  cloudflare/worker             Worker and Durable Objects; D1, R2, better-auth, MCP transport,
                                AI providers; HTTP handlers; the one place server Layers compose
  cloudflare/deploy             Alchemy stack (it applies the D1 migrations), deploy checks, smoke
  web/app                       SvelteKit app; browser Layers
  web/ui                        Svelte design-system components                 @partyround/ui
  web/atom-svelte               Svelte 5 adapter for atoms
  tvos/app                      Expo app for Apple TV                           @partyround/tvos
  tvos/ui                       React Native stage kit
  tvos/games/<id>               each game's Apple TV view (until screen primitives)
  tvos/release/                 TestFlight script, store art

tools/dependency-rules          the lint for the rules below
docs/
.github/CODEOWNERS
```

## Rules

`tools/dependency-rules` checks these in `pnpm vpr check`, so breaking one fails CI. It reads each
package's `package.json` and the imports in its source. Test files (`*.test.ts`,
`*.test-support.ts`, `testing/`, `test-support/`) and a package's build `scripts/` may import
platform modules; every other rule holds for them too.

1. `contracts/*` holds declarations only and depends on no other workspace package except
   other contracts, without cycles. `contracts/protocol/*` may also use `games/*`: packs and
   decks travel over HTTP, so the wire names each game's content schema. `contracts/tokens`
   depends on nothing.
2. `server/*` and `client/*` depend on `contracts/*` and `games/*` and their own side. They never
   import each other, and never import a platform module: `node:*`, Workers, Svelte, React
   (Native), Expo, better-auth, the D1 and Durable Object drivers. Contracts and games are held
   to the same list.
3. A server feature never imports another feature's implementation. When `library` needs the
   room, it uses the tag from `room/contract`, not `room/live`. A test may load a neighbour's
   in-memory implementation through its `/testing` export.
4. `games/<id>` depend only on `games/sdk` and `contracts/schema`; the registry on games.
5. `platforms/<p>` may depend on everything except another platform. `platforms/cloudflare`
   takes `server/*`; `platforms/web` and `platforms/tvos` take `client/*`.
6. Layers are composed (`Layer.provide`, `Layer.merge`) only in `platforms/<p>`, at the
   application's entry point. A contract, server or game package may define its own Layers but
   not wire them to others. `client/*` is the exception: an atom runtime is declared with the
   atoms that use it, so it carries default Layers (fetch, WebSocket) that a platform or a test
   replaces through the registry.
7. Packages expose their public surface through `exports`, and declare every workspace package
   they import. Deep imports and relative imports across packages are not allowed.

## Why

**Small packages keep caches precise.** The task runner caches and runs tasks per package. A
change to `library/live` rebuilds and retests only that package and the apps that include it. A
change to `protocol/library` reaches library on both sides, not the room or the TV screens. One
large shared package would invalidate everything downstream on every edit.

**Contracts apart from implementations prevent cycles and slow tests.** If one package both
declares and implements a service, every consumer pulls in the whole implementation and its
dependencies. Features would then depend on each other in circles, and a test of one feature
would load half the server. With tags in a contract package, a feature's tests load that
feature, its contracts and test Layers for its neighbours.

**A contract package is split out only when someone else needs it.** A feature starts as one
package. It gets a `contract` package when a second feature depends on it. Today that is `room`
(used by library and MCP), `library` (used by MCP), `images` (used by library, AI and MCP) and
`ai` (used by library). `display`, `auth` and `mcp` have no consumer but the worker, and a split
would only double the package files. `server/db` is shared infrastructure, not a feature: the
Drizzle tables and the `Database` tag, with the D1 migrations beside the schema they come from.
The platform supplies the driver (`databaseFromD1`).

**Tokens are a contract.** The palette and type scale are shared by the screen models in
`client/display` (a seat's colour is part of the model), the web pages and the Apple TV, so they
sit in `contracts/tokens` where every side may read them, not in a platform.

**Effect already declares the generic services.** `Clock` and `Random` come from `effect`;
`Socket`, `HttpClient` and `KeyValueStore` come from `effect/socket`, `effect/http` and
`effect/persistence`. A feature declares only
what is its own, next to the code that needs it, and the platform provides it as a Layer. A
missing Layer shows up in the `R` type of `Effect<A, E, R>` and fails the build.

**Games draw through primitives** (the second step of #153). A game returns screen models built from the primitives in
`games/sdk`: question card, option grid, portrait, timer, scoreboard, podium, word list and
reveal. It returns one for the big screen and one per phone role. `platforms/web` and
`platforms/tvos` render every primitive. A new game is one folder in `games/` and shows up on
phones, the web big screen and the Apple TV with no UI work. A game that needs a view the
catalog cannot express adds `platforms/<p>/games/<id>`. That is the exception, and a sign that
the catalog needs a new primitive.

## Adding things

- **A game:** a package in `games/<id>` implementing `games/sdk`, plus one line in
  `games/registry`.
- **A backend feature:** a package in `server/<feature>`, its wire contract in
  `contracts/protocol/<feature>` (added to `PartyRoundApi` in `contracts/protocol/api`), and its
  Layer wired in `platforms/cloudflare/worker/src/lib/runtime/app-layer.ts`.
- **A screen primitive** (once they land): the type in `games/sdk` and a renderer in each of
  `platforms/web` and `platforms/tvos`.
- **A package:** `package.json` with `exports` and its workspace dependencies, a `tsconfig.json`
  with a `typecheck` script, and its tests under a project in the root `vite.config.ts` if no
  glob there covers it yet.
- **A platform:** a folder in `platforms/` that provides the Layers its side needs and renders
  the primitives.
