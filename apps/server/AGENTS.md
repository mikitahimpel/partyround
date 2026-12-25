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

- `$lib/modules/auth` — better-auth integration, session lookup
- `$lib/modules/user` — user lookups
- `$lib/modules/room` — room lifecycle, membership, `RoomGateway` and `AiQuota` (Durable Object clients)
- `$lib/modules/game` — game state, players, roles, engines, WS handlers, AI services, `AiGateway`
- `$lib/core` — auth helpers and shared errors for the room Durable Object
- `$lib/http` — `HttpApiBuilder` group handlers, the `Authentication` middleware, `toApiError`
- `$lib/runtime` — `WorkerEnv`, typed `Config` services, the layer graph and the Worker edge

## Module File Layout

Each module under `src/lib/modules/<name>/` follows the same shape:

```
<name>-service.ts     # Business logic (Context.Service with a static layer)
<name>-repository.ts  # Data access  (Context.Service with a static layer)
<name>-errors.ts      # Schema.TaggedError classes
index.ts              # Public surface — re-export everything
```

## HTTP

- The contract is `PartyRoundApi` in `@partyround/protocol`; never add an endpoint here without
  adding it there first. Handlers in `src/lib/http` delegate to services and map domain failures
  with `Effect.catch(toApiError)`; unclassified failures become a logged `Internal` with a
  correlation id.
- `src/lib/runtime/worker-edge.ts` is the only place that sees raw Requests: better-auth is
  mounted as-is under `/auth/*` and `/ws/room/:code` goes to the room Durable Object unchanged.
  Everything else is the HttpApi.
- Raw Worker `env` enters once, through `WorkerEnv.layer(env)`; services read typed
  `AuthConfig`/`AiConfig` (`effect` `Config`) or `WorkerEnv` bindings, never `env` directly.

Co-locate tests as `<file>.test.ts` next to the source.

## Effect-ts

- Services and repositories are `Context.Service` classes with a static `layer`.
- Errors are `Schema.TaggedError` subclasses living in `<module>-errors.ts`. Never `throw` inside an Effect chain — fail with a tagged error and let the caller handle it.
- Compose layers once, in `src/lib/runtime/app-layer.ts`, and provide them at the edge (Worker, DO entry point). Inner code only depends on tags.
- Use `getEngineLayer(mode)` to pick the right `GameEngine` (`WhoAmIEngineLive` / `QuizEngineLive`) per room mode — don't reference engine implementations directly from routes or services.

## WebSocket Protocol

- Clients send `ActionMessage`s; the server broadcasts `SyncMessage`s (entity-based diffs).
- Schemas live in `packages/shared/schema` — never define ad-hoc message shapes in the server.
- Route incoming actions through `handleWsMessage` in `modules/game/ws-handler.ts`; outgoing broadcasts go through `WsBroadcast`.

## Testing

- Mock dependencies with `Layer.succeed(Tag, stub)` — no import mocks, no `vi.mock` of internal modules.
- Write new tests with `@effect/vitest` (`it.effect`). Endpoint tests send real Requests through
  `makeTestApi` (`src/test-support/api-harness.ts`), which serves `PartyRoundApi` over fakes.
- Hit the real D1/SQLite layer in `integration.test.ts`; unit tests stay layer-mocked.
