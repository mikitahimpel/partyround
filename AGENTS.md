# AGENTS.md

## Project Overview

"PartyRound" — a multiplayer party game platform (Who Am I, Quiz and Board). Full-stack TypeScript monorepo deployed on Cloudflare.

## Tech Stack

Every version lives in the pnpm `catalog:` in `pnpm-workspace.yaml`; package manifests only say `catalog:`.

- **Frontend:** SvelteKit 3 (Svelte 5 runes), TailwindCSS 4, shadcn/ui (bits-ui), Effect atoms (`@partyround/client-session`, `@partyround/atom-svelte`)
- **Backend:** Cloudflare Workers + Durable Objects, Effect 4 (`HttpApi`, services, errors, Schema, AI), better-auth
- **Database:** Cloudflare D1 + Durable Object SQLite through Drizzle ORM, behind the Effect `Database` service
- **AI:** `effect/ai` with `@effect/ai-anthropic`, and Gemini through `@effect/ai-openai-compat`
- **Tooling:** TypeScript 7, vite-plus 1 (`vp`: dev, build, lint, format, check, test with its pinned Vitest)
- **Infrastructure:** Alchemy 2 beta with `@alchemy.run/cloudflare` (IaC), R2 (images)

## Repository Structure

The layout and its seven dependency rules are in `docs/architecture.md`; read it before adding a
package or an import across packages. `tools/dependency-rules` enforces the rules in
`pnpm vpr check`.

```
contracts/   schema, tokens, protocol/<feature> (HttpApi groups), protocol/api (PartyRoundApi)
server/      db, <feature>/contract + <feature>/live (room, library, images, ai), display, auth, mcp
client/      session (atoms, RoomSocket), display/{model,screen,games/<id>}
games/       sdk, quiz, who-am-i, board, registry
platforms/   cloudflare/{worker,deploy}, web/{app,ui,atom-svelte}, tvos/{app,ui,games,release}
tools/       dependency-rules, style-lint
```

## Commands

Node 26 and pnpm 11 come from `flake.nix` (nixpkgs builds pinned by `flake.lock`); don't use
fnm or a global Node. Enter the shell with `nix develop` or `direnv allow`, or run a command in
it with `nix develop -c <command>`.

- `nix run .#gate`: the gate below, from a frozen install, on the flake's toolchain.
- `nix run .#tv-testflight [-- --build <n>]`: archive the Apple TV app and upload it to TestFlight,
  with the App Store Connect key resolved by `pp run` from
  `platforms/tvos/release/.env.testflight.pass`. Production web deploys run only in GitHub Actions
  (`.github/workflows/deploy.yml`), so the flake has no deploy app.
- `pnpm dev`: Alchemy dev (API Worker on :1337, web on :5173). Needs a Cloudflare profile
  (`pnpm auth:cloudflare`).
- `pnpm dev:vite`: the web app alone.
- `pnpm --filter @partyround/cloudflare-playtest test`: play every game end to end on the
  Worker in workerd (about 20 s); CI runs it in `playtest.yml` when a change can reach a game.
- Gate: `pnpm vpr check && pnpm vpr typecheck && pnpm vpr test && pnpm vpr build`, then
  `pnpm audit --prod`.

## Architecture & Conventions

### Backend packages

A server feature is `server/<feature>` or, when another feature uses it, a pair:

```
<feature>/contract/src   # tags with explicit shapes, errors, `testing/` fakes for neighbours
<feature>/live/src       # <name>-service.ts exports <Name>Live = Layer.effect(<Name>, ...),
                         # repositories as Context.Service with a static layer
```

Platform implementations (D1, R2, Durable Objects, better-auth, AI providers) and every Layer
composition live in `platforms/cloudflare/worker`; see its `AGENTS.md`.

### Effect 4

Read `node_modules/effect/CLAUDE.md` and the Effect source before writing Effect code; v3 docs
and v3 package names (`@effect/platform`, `@effect/sql*`, `@effect/ai`) no longer apply.

- Services: `class X extends Context.Service<X>()("X", { make })` with
  `static readonly layer = Layer.effect(X, X.make)`, or `Context.Service<X, Shape>()("X")`
  for an interface with several implementations (`GameEngine`).
- Methods: `Effect.fn("X.method")(function* () { ... })`.
- Errors: `class E extends Schema.TaggedError<E>()("E", { message: Schema.String }) {}`.
- Schema: `Schema.Literals([...])`, `Schema.Union([...])`, `Schema.Record(key, value)`, checks
  with `.check(Schema.isMaxLength(n), ...)`, decode with `Schema.decodeUnknownResult` or
  `Schema.decodeUnknownEffect`.
- Database access goes through `Database.use((db) => ...)` from `@partyround/server-db`; the
  worker provides it with `databaseFromD1`, tests with `memoryDatabase`
  (`@partyround/server-db/testing`).

### Key patterns

- **GameEngine** abstraction — a `Context.Service` with `WhoAmIEngineLive` and `QuizEngineLive`, selected by room mode
- **Session atoms** (`@partyround/client-session`): `RoomSocket` folds `ServerMessage`s through
  the connection and room session machines into per-game atoms; HTTP goes through `AtomHttpApi`
- **Game client projections** (`<Game>Client` in each game package) turn a player view into the
  model the screens render
- **Custom WebSocket protocol** — client sends `ActionMessage`, server broadcasts `SyncMessage` (entity-based sync)

### SvelteKit 3

- Config lives in `platforms/web/app/vite.config.ts` (`sveltekit({ ... })`); there is no `svelte.config.js`.
- `$lib` is kept through the plugin's `alias` until the move to `#lib` imports.
- Hook types come from `@sveltejs/kit/hooks`; private env vars are declared in
  `platforms/web/app/src/env.ts` and read from `$app/env/private`.

### Naming

- Files: `kebab-case`
- Types: `PascalCase`
- Variables: `camelCase`
- Unused params: prefix with `_`

### Code style

- 2-space indentation
- Strict TypeScript everywhere
- Lines up to 100 characters

### Testing

- Server: co-located `*.test.ts`, mock with `Layer.succeed` (no import mocks); a neighbour's
  fakes come from its `/testing` export
- Web: `@testing-library/svelte`, props or an atom registry wrapper; see
  `platforms/web/app/AGENTS.md`
