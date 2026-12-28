# Server App Rules

## Module Imports

Never import from module internals. Always import through the module's `index.ts`.

```ts
// WRONG — importing from module internals
import { RoomService } from "$lib/modules/room/room-service";
import { RoomStore } from "$lib/modules/game/room-store";

// CORRECT — import through module index
import { RoomService } from "$lib/modules/room";
import { RoomStore } from "$lib/modules/game";
```

Module paths:

- `$lib/modules/auth` — better-auth integration, session lookup
- `$lib/modules/user` — user lookups
- `$lib/modules/room` — room lifecycle, membership, `RoomGateway` and `AiQuota` (Durable Object clients)
- `$lib/modules/game` — the room host (WS handler, room store, connections), AI services, `AiGateway`
- `$lib/modules/library` — content packs, game nights, AI pack generation and room plans
  (`RoomPlanService`: start a night, next game, load a pack into a room)
- `$lib/modules/image` — pictures for packs: `ImageStore` (bytes sniffed and size-checked, R2
  `IMAGES` plus the D1 `images` table), `ImageGenerator` (Gemini, a placeholder PNG without a
  key) and the SSRF-safe `ImageFetcher` for MCP's `upload_image`
- `$lib/modules/display` — display pairing (`DisplayService`, the pure pairing machine) for TVs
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
  mounted as-is under `/auth/*`, and `/ws/room/:code` (players) and `/ws/room/:code/display`
  (paired displays) go to the room Durable Object unchanged.
  Everything else is the HttpApi.
- Raw Worker `env` enters once, through `WorkerEnv.layer(env)`; services read typed
  `AuthConfig`/`AiConfig` (`effect` `Config`) or `WorkerEnv` bindings, never `env` directly.

Co-locate tests as `<file>.test.ts` next to the source.

## Effect-ts

- Services and repositories are `Context.Service` classes with a static `layer`.
- Errors are `Schema.TaggedError` subclasses living in `<module>-errors.ts`. Never `throw` inside an Effect chain — fail with a tagged error and let the caller handle it.
- Compose layers once, in `src/lib/runtime/app-layer.ts`, and provide them at the edge (Worker, DO entry point). Inner code only depends on tags.

## Games and the WebSocket protocol

- Game rules live in `packages/games/*` as pure state machines; the server never holds rules.
  See `docs/GAME_MODULES.md`.
- `room-do.ts` and `modules/game/ws-handler.ts` are a thin host: decode the `ClientMessage`,
  run the room machine's `transition`, persist the record (`RoomStore`, Effect SQL on the
  Durable Object's SQLite), broadcast a per-player `Snapshot` plus the events.
- Message schemas come from `@partyround/game-core` (`makeClientMessageSchema`,
  `makeServerMessageSchema`); never define ad-hoc message shapes in the server.
- Timers are data: transitions return `Schedule`/`Cancel` commands, the host keeps them in the
  record and fires them from the Durable Object alarm (`fireDueTimers`).

## Testing

- Mock dependencies with `Layer.succeed(Tag, stub)` — no import mocks, no `vi.mock` of internal modules.
- Write new tests with `@effect/vitest` (`it.effect`). Endpoint tests send real Requests through
  `makeTestApi` (`src/test-support/api-harness.ts`), which serves `PartyRoundApi` over fakes.
- Room host tests run on real SQLite through `room-host.test-support.ts` (node:sqlite behind the
  Durable Object `SqlStorage` interface).
