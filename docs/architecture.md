# Architecture

This is the target layout of the repository. The migration is tracked in #153; until it lands,
code still lives in `apps/` and `packages/`, and [GAME_MODULES.md](GAME_MODULES.md) describes the
current game packages.

The layout borrows the Linux kernel's ideas and keeps TS, JS and Effect names:

| Linux idea                                                  | Here                                                                                      |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Userspace and the kernel meet only at the syscall interface | `client/` and `server/` meet only at `contracts/`                                         |
| Portable core, everything machine-specific in `arch/`       | `server/`, `client/` and `games/` are platform-free; every platform lives in `platforms/` |
| Drivers implement one interface and register in one table   | Games implement `games/sdk` and register in `games/registry`                              |
| `MAINTAINERS`                                               | `.github/CODEOWNERS`                                                                      |

## Layout

```
contracts/                      declarations only: Schema, types, errors; no Layer, no I/O
  schema/                       ids, primitives, ImageRef
  protocol/room                 one package per feature: HttpApi group, WebSocket messages
  protocol/library
  protocol/display
  protocol/images
  protocol/auth

server/                         backend logic, no platform
  room/contract                 RoomService and the stores it needs, as Context.Service tags
  room/live                     the room machine: moves, timers, host, rounds
  library/contract              PackService, GameNightService
  library/live                  packs, game nights, room plans, pack generation
  display/                      TV pairing
  images/                       image validation, storage and generation, behind its own tags
  auth/                         access policy
  mcp/                          MCP tools, resources and prompts over library and room

client/                         frontend logic, no UI framework
  session/                      room connection and state on atoms
  display/                      big-screen state machine

games/                          pure game packages: no I/O, no UI framework
  sdk/                          GameDefinition, pack content, screen primitives
  quiz/  who-am-i/  signal/     rules, packs, rulebook, screen models
  registry/                     the one table of games

platforms/                      everything that touches a platform
  cloudflare/                   Worker, Durable Objects, D1, R2, better-auth, MCP transport,
                                AI providers; deploy/: Alchemy stack, D1 migrations, smoke test
  web/                          SvelteKit app, Svelte UI kit, screen renderer, browser Layers
  tvos/                         Expo app, React Native UI kit, screen renderer, remote;
                                release/: TestFlight script, store assets
  tokens/                       design tokens both renderers read

docs/
.github/CODEOWNERS
```

## Rules

Lint enforces these, so breaking one fails CI.

1. `contracts/*` holds declarations only and depends on no other workspace package except
   other contracts, without cycles.
2. `server/*` and `client/*` depend on `contracts/*` and `games/*`. They never import each
   other, and never import DOM, Node, Workers, Svelte or React Native.
3. A feature package never imports another feature's implementation. When `library` needs the
   room, it uses the tag from `room/contract`, not `room/live`.
4. `games/*` depend only on `games/sdk` and `contracts/schema`.
5. `platforms/<p>` may depend on everything except another platform. `platforms/cloudflare`
   takes `server/*`; `platforms/web` and `platforms/tvos` take `client/*`.
6. Layers are composed only in `platforms/<p>`, at the application's entry point.
7. Packages expose their public surface through `exports`. Deep imports across top-level
   directories are not allowed.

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
(used by library, display and MCP) and `library` (used by MCP). The others have no consumer but
the app, and a split would only double the package files.

**Effect already declares the generic services.** `Clock` and `Random` come from `effect`;
`Socket`, `HttpClient` and `KeyValueStore` come from `effect/socket`, `effect/http` and
`effect/persistence`. A feature declares only
what is its own, next to the code that needs it, and the platform provides it as a Layer. A
missing Layer shows up in the `R` type of `Effect<A, E, R>` and fails the build.

**Games draw through primitives.** A game returns screen models built from the primitives in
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
  `contracts/protocol/<feature>`, and its Layer wired in `platforms/cloudflare`.
- **A screen primitive:** the type in `games/sdk` and a renderer in each of `platforms/web` and
  `platforms/tvos`.
- **A platform:** a folder in `platforms/` that provides the Layers its side needs and renders
  the primitives.
