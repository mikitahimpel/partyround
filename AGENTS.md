# AGENTS.md

## Project Overview

"PartyRound" — a multiplayer party game platform (currently "Who Am I" and Quiz modes). Full-stack TypeScript monorepo deployed on Cloudflare.

## Tech Stack

Every version lives in the pnpm `catalog:` in `pnpm-workspace.yaml`; package manifests only say `catalog:`.

- **Frontend:** SvelteKit 3 (Svelte 5 runes), TailwindCSS 4, shadcn/ui (bits-ui), Effect atoms (`@partyround/client-session`, `@partyround/atom-svelte`)
- **Backend:** Cloudflare Workers + Durable Objects, Effect 4 (`HttpApi`, services, errors, Schema, AI), better-auth
- **Database:** Cloudflare D1 + Durable Object SQLite through Drizzle ORM, behind the Effect `Database` service
- **AI:** `effect/ai` with `@effect/ai-anthropic`, and Gemini through `@effect/ai-openai-compat`
- **Tooling:** TypeScript 7, vite-plus 1 (`vp`: dev, build, lint, format, check, test with its pinned Vitest)
- **Infrastructure:** Alchemy 2 beta with `@alchemy.run/cloudflare` (IaC), R2 (images)

## Repository Structure

The target layout and its rules are in `docs/architecture.md` (migration: #153). Current layout:

```
apps/
  server/             # HttpApi handlers, services and room Durable Object
  web/                # SvelteKit frontend
packages/
  server/db/          # Drizzle schemas, migrations, the Database service
  shared/protocol/    # The HTTP contract (Effect HttpApi): groups, payloads, status errors
  shared/schema/      # Shared domain types & WS message schemas (Effect Schema)
  shared/design-tokens/ # Colour, type, spacing, radius, elevation, motion tokens + tokens.css
  web/ui/             # Svelte design-system components (@partyround/ui)
  client/session/     # Framework-free session: RoomSocket, connection and room machines, atoms
  client/atom-svelte/ # Svelte 5 adapter: fromAtom, useAtomAction
```

## Commands

Run under Node 24.

- `pnpm dev`: Alchemy dev (API Worker on :1337, web on :5173). Needs a Cloudflare profile
  (`pnpm auth:cloudflare`).
- `pnpm dev:vite`: the web app alone.
- Gate: `pnpm vpr check && pnpm vpr typecheck && pnpm vpr test && pnpm vpr build`, then
  `pnpm audit --prod`.

## Architecture & Conventions

### Backend module structure (`apps/server/src/lib/modules/`)

```
module/
  index.ts              # Re-exports everything
  <name>-service.ts     # Business logic (Context.Service with a static layer)
  <name>-repository.ts  # Data access (Context.Service with a static layer)
  <name>-errors.ts      # Schema.TaggedError classes
```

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
- Database access goes through `Database.use((db) => ...)` from `@partyround/server-db`
  (`Database.fromD1`, `Database.fromDurableObjectStorage`, `Database.fromClient` in tests).

### Key patterns

- **GameEngine** abstraction — a `Context.Service` with `WhoAmIEngineLive` and `QuizEngineLive`, selected by room mode
- **Session atoms** (`@partyround/client-session`): `RoomSocket` folds `ServerMessage`s through
  the connection and room session machines into per-game atoms; HTTP goes through `AtomHttpApi`
- **Game client projections** (`<Game>Client` in each game package) turn a player view into the
  model the screens render
- **Custom WebSocket protocol** — client sends `ActionMessage`, server broadcasts `SyncMessage` (entity-based sync)

### SvelteKit 3

- Config lives in `apps/web/vite.config.ts` (`sveltekit({ ... })`); there is no `svelte.config.js`.
- `$lib` is kept through the plugin's `alias` until the move to `#lib` imports.
- Hook types come from `@sveltejs/kit/hooks`; private env vars are declared in
  `apps/web/src/env.ts` and read from `$app/env/private`.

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

- Server: co-located `*.test.ts`, mock with `Layer.succeed` (no import mocks)
- Web: `@testing-library/svelte`, props or an atom registry wrapper; see
  `apps/web/AGENTS.md`
