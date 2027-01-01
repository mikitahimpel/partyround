# Architecture

This is the layout of the repository (#153). [GAME_MODULES.md](GAME_MODULES.md) describes the game
contract.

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
  ai/live                       quiz, role, deck and cover generators, the pack interview
  display                       TV pairing
  auth                          AuthService tag, guest tokens, users, connected apps
  mcp                           MCP tools, resources and prompts over library and room

client/                         frontend logic, no UI framework
  session                       room connection and state on atoms, AtomHttpApi
  display/model                 boards, podium, clock, seats, palette, prop faces, game marks
                                and assets
  display/screen                the big screen: TvScreen, live projection, demo, credentials

games/                          pure game packages: no I/O, no UI framework
  sdk                           GameDefinition, room lifecycle, protocol builders, pack content,
                                screen primitives, demo seats
  quiz  who-am-i  board         rules, packs, rulebook, player views, big screen
  registry                      the one table of games                          @partyround/games

platforms/                      everything that touches a platform
  cloudflare/worker             Worker and Durable Objects; D1, R2, better-auth, MCP transport,
                                AI providers; HTTP handlers; the one place server Layers compose
  cloudflare/deploy             Alchemy stack (it applies the D1 migrations), deploy checks, smoke,
                                the image sweep (docs/operations.md)
  cloudflare/playtest           every game played end to end on the Worker in workerd, and the
                                production playtest
  web/app                       SvelteKit app, the screen renderer, browser Layers
  web/ui                        Svelte design-system components                 @partyround/ui
  web/atom-svelte               Svelte 5 adapter for atoms
  web/visual-audit              every page and game phase measured in Chromium; CI fails on layout
                                problems (overflow, uneven controls, cramped text, focus rings)
  tvos/app                      Expo app for Apple TV                           @partyround/tvos
  tvos/ui                       React Native stage kit and the screen renderer
  tvos/release/                 TestFlight script, store art

tools/dependency-rules          the lint for the rules below
tools/style-lint                tokens-only styles and one surface per level in the web app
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
`ai` (used by library and MCP). `display`, `auth` and `mcp` have no consumer but the worker, and a split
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

**Games draw through primitives.** A game describes its big screen as data built from the
catalog in `games/sdk` (below), and `platforms/web` and `platforms/tvos` each render every
primitive once. A new game is one folder in `games/` and shows up on the web big screen and the
Apple TV with no UI work. A game that needs a view the catalog cannot express adds a primitive,
not a per-platform view.

## Screen primitives

`@partyround/game-sdk/screen` declares the catalog; each game exports a `BigScreen` from
`games/<id>/src/big-screen`, and the two renderers draw any `StageScreen`:

```ts
interface BigScreen<View extends { readonly _tag: string }> {
  readonly title: string; //                       "Quiz", in the header
  readonly eyebrow: (view: View) => string; //     "Question 3 of 10", after the title
  readonly screen: (view: View, scene: Scene) => StageScreen;
  readonly standings: (view: View, seats: Seats) => Standings; //               the podium
  readonly picturesAhead: (view: View) => ReadonlyArray<ImageRef>; //            preload
  readonly demo: ReadonlyArray<(startedAt: number) => View>; //                  demo beats
}
```

`Scene` is what the room adds to the view: the seats and the room's timer. A screen names
players by id; the renderer gives each the name and colour of their seat, so games never touch
the palette. Answer colours are a position (`tone`), resolved by the renderer the same way.

### Screens

A `StageScreen` is one of four layouts. Everything on it sits inside the frame the platform
draws around it (header, safe area).

| Screen     | Holds                                                                | Quiz               | Who Am I         | Board                                 | Drawing (imagined) |
| ---------- | -------------------------------------------------------------------- | ------------------ | ---------------- | ------------------------------------- | ------------------ |
| `Moment`   | a prop, a title and a line, centred                                  | choosing questions |                  | getting ready                         | choosing a word    |
| `Play`     | a `Heading`, body blocks top to bottom, a footer                     | a question         | guessing, reveal | the board, a question, a bid, a final | drawing            |
| `Showcase` | a prop on a card beside a title, a line and `People`; a footer       |                    | writing roles    |                                       |                    |
| `Results`  | a prop and title over numbered `ResultRow`s, `Standing` pills beside | round over         |                  | the final and the scores              | round over         |

### Parts

| Part        | What it shows                                                                                                                                                    | Used by                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `Heading`   | an optional prop (with a counter on its face), a title at `hero`, `headline` or `title` size, an optional line, and on the right a timer puck or a picture       | every `Play`                       |
| `Choices`   | answers in a grid: `cards` (tall, keyed A–D, a picture card when any answer has one) or `pills` (short, three a row); each answer is `open`, `chosen` or `faded` | quiz answers                       |
| `Placard`   | one wide card with a line, in place of `Choices`                                                                                                                 | quiz typed answer                  |
| `Deal`      | a row of dealt cards, each a caption, a badge and a value, or face down until dealt                                                                              | drawing hints                      |
| `People`    | players' cards in a grid: `cards` (portrait, name, a secret that is shown or `?`, ringed when it is their turn) or `pills` (name and a note, lit when done)      | who am I roles and pairs           |
| `Grid`      | columns of cells under titles: each cell `open`, `picked` (lit, in play) or `played` (an empty slot)                                                             | board; quiz «Сетка тем»            |
| `Sketch`    | a drawing as strokes in the drawer's colour, filling the body                                                                                                    | drawing (designed, not built)      |
| `Tokens`    | every player's token, lit once they have acted, with a note                                                                                                      | quiz, who am I, board              |
| `Awards`    | a pill per player who scored, with the points, or a line when nobody did                                                                                         | board                              |
| `ResultRow` | a number, a line and a note in a dark row                                                                                                                        | quiz results                       |
| `Standing`  | a player or a team with points and a mark (`turn`, `done`); ranked by the renderer                                                                               | every game's podium and side board |

The imagined drawing game is the check that the catalog is general: it needs only `Sketch` more.
A drawer's phone sends strokes; the big screen is `Play { Heading (who draws, the timer), Deal
(the hint letters, dealt as they are revealed), Sketch, Tokens (who has guessed) }`, then
`Results` with the words drawn. `Sketch` is declared here and built when that game is.

`games/registry` pairs each game with its big screen in `bigScreens`, a table keyed by game id
and typed so a big screen must fit its game's display view. The client dispatches through it:
`client/display/screen` opens each game's display session and draws each view from that table
(a `GameStage` is a view packed with its own big screen), so it holds no case per game. A
registry test fails when a registered game has no big screen, or a demo beat its display view
rejects.

Phone screens stay per game, by decision: they exist only on the web, where each game keeps its
own interactive screens in `platforms/web/app/src/lib/modules/game/<id>`, so a shared
description would remove no duplication. They move onto primitives when a second phone platform
does.

## Adding things

- **A game:** a package in `games/<id>` implementing `games/sdk` and exporting its `BigScreen`,
  plus its lines in `games/registry` (`games` and `bigScreens`) and its id in `GameModeId`. Its
  phone screens go in `platforms/web/app/src/lib/modules/game/<id>`.
- **A backend feature:** a package in `server/<feature>`, its wire contract in
  `contracts/protocol/<feature>` (added to `PartyRoundApi` in `contracts/protocol/api`), and its
  Layer wired in `platforms/cloudflare/worker/src/lib/runtime/app-layer.ts`.
- **A screen primitive:** the type in `games/sdk/src/screen` and a renderer in each of
  `platforms/web/app/src/lib/modules/display/screen` and `platforms/tvos/ui/src/screen`.
- **A package:** `package.json` with `exports` and its workspace dependencies, a `tsconfig.json`
  with a `typecheck` script, and its tests under a project in the root `vite.config.ts` if no
  glob there covers it yet.
- **A platform:** a folder in `platforms/` that provides the Layers its side needs and renders
  the primitives.
