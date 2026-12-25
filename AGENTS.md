# CLAUDE.md

## Project Overview

"PartyRound" — a multiplayer party game platform (currently "Who Am I" and Quiz modes). Full-stack TypeScript monorepo deployed on Cloudflare.

## Tech Stack

- **Frontend:** SvelteKit 2 (Svelte 5 runes), TailwindCSS 4, shadcn/ui (bits-ui), TanStack Query + Form + DB, native WebSocket
- **Backend:** Cloudflare Workers + Durable Objects, Hono, Effect-ts (DI, error handling), better-auth
- **Database:** Cloudflare D1 + Durable Object SQLite, Drizzle ORM, @effect/sql
- **Infrastructure:** Alchemy (IaC), R2 (images), vite-plus (lint/format/check/test)

## Repository Structure

```
apps/
  server/             # Hono API modules and room Durable Object
  web/                # SvelteKit frontend
packages/
  server/db/          # Drizzle schemas, migrations, Effect SQL layers
  shared/schema/      # Shared domain types & WS message schemas (Effect Schema)
  shared/design-tokens/ # Colour, type, spacing, radius, elevation, motion tokens + tokens.css
  web/ui/             # Svelte design-system components (@partyround/ui)
```

## Architecture & Conventions

### Backend module structure (`apps/server/src/lib/modules/`)

```
module/
  index.ts              # Re-exports everything
  <name>-service.ts     # Business logic (Effect Context.Tag + Live Layer)
  <name>-repository.ts  # Data access (Effect Context.Tag + Live Layer)
  <name>-routes.ts      # Hono routes
  <name>-errors.ts      # Data.TaggedError classes
```

### Key patterns

- **Effect-ts** for DI (Context.Tag + Layer), error handling (Data.TaggedError), and service composition
- **GameEngine** abstraction — a `Context.Tag` with `WhoAmIEngineLive` and `QuizEngineLive`, selected by room mode
- **TanStack DB collections** for real-time game state (seeded via HTTP, updated via WebSocket sync)
- **TanStack Query** for non-realtime HTTP data (e.g., dashboard)
- **Svelte context API** for dependency injection (ApiClient, WsClient, SessionStore, game contexts)
- **Custom WebSocket protocol** — client sends `ActionMessage`, server broadcasts `SyncMessage` (entity-based sync)

### Naming

- Files: `kebab-case`
- Types: `PascalCase`
- Variables: `camelCase`
- Unused params: prefix with `_`

### Code style

- 2-space indentation
- Strict TypeScript everywhere

### Testing

- Server: co-located `*.test.ts`, mock with `Layer.succeed` (no import mocks)
- Web: `@testing-library/svelte`, wrapper components for context injection
