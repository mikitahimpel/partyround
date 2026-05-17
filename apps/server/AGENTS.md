# Server App Rules

## Module Imports

Never import from module internals. Always import through the module's `index.ts`.

```ts
// WRONG — importing from module internals
import { RoomService } from "$lib/modules/room/room-service";
import { WhoAmIEngineLive } from "$lib/modules/game/engine/who-am-i";

// CORRECT — import through module index
import { RoomService } from "$lib/modules/room";
import { WhoAmIEngineLive } from "$lib/modules/game";
```

Module paths:

- `$lib/modules/auth` — better-auth integration, session helpers
- `$lib/modules/user` — user CRUD and routes
- `$lib/modules/room` — room lifecycle, membership
- `$lib/modules/game` — game state, players, roles, engines, WS handlers, AI helpers
- `$lib/core` — `ApiClient`, auth helpers, shared errors, AI config

## Module File Layout

Each module under `src/lib/modules/<name>/` follows the same shape:

```
<name>-service.ts     # Business logic (Context.Tag + Live Layer)
<name>-repository.ts  # Data access  (Context.Tag + Live Layer)
<name>-routes.ts      # Hono routes
<name>-errors.ts      # Data.TaggedError classes
index.ts              # Public surface — re-export everything
```

Co-locate tests as `<file>.test.ts` next to the source.

## Effect-ts

- Services and repositories are declared as `Context.Tag` with a matching `Live` `Layer` exported from the same file.
- Errors are `Data.TaggedError` subclasses living in `<module>-errors.ts`. Never `throw` inside an Effect chain — fail with a tagged error and let the caller handle it.
- Compose layers at the edge (route handler / DO entry point). Inner code only depends on tags.
- Use `getEngineLayer(mode)` to pick the right `GameEngine` (`WhoAmIEngineLive` / `QuizEngineLive`) per room mode — don't reference engine implementations directly from routes or services.

## WebSocket Protocol

- Clients send `ActionMessage`s; the server broadcasts `SyncMessage`s (entity-based diffs).
- Schemas live in `packages/shared/schema` — never define ad-hoc message shapes in the server.
- Route incoming actions through `handleWsMessage` in `modules/game/ws-handler.ts`; outgoing broadcasts go through `WsBroadcast`.

## Testing

- Mock dependencies with `Layer.succeed(Tag, stub)` — no import mocks, no `vi.mock` of internal modules.
- Run effects with `Effect.runPromise` (or `Effect.runPromiseExit` when asserting on failures).
- Hit the real D1/SQLite layer in `integration.test.ts`; unit tests stay layer-mocked.
