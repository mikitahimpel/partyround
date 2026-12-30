# Cloudflare Worker

The API Worker, the room and MCP Durable Objects, and the Cloudflare and better-auth
implementations of the server's contracts. Backend logic lives in `server/*`
(`docs/architecture.md`); this package wires it to the platform.

## Where things are

- `src/worker.ts`, `src/room-do.ts`, `src/mcp-do.ts`: the entry points Alchemy deploys.
- `src/lib/http` — `HttpApiBuilder` group handlers, the `Authentication` middleware, `toApiError`
- `src/lib/runtime` — `WorkerEnv`, typed `Config` services, `app-layer.ts` (the one place the
  server's Layers are composed), `ai-layer.ts`, the Worker edge
- `src/lib/platform` — what implements a server contract on Cloudflare:
  - `database.ts`: `databaseFromD1`, `databaseFromDurableObjectStorage`
  - `images.ts`: the R2 `ImageBucket`, the fetch-based `ImageFetcher` and Gemini wiring
  - `room/`: `RoomGatewayLive` and `AiQuotaLive` over the `ROOM_DO` namespace
  - `auth/`: the better-auth adapter and `AuthServiceLive` (better-auth sessions, guest tokens)
  - `ai/`: Anthropic and Google language-model Layers
  - `mcp/`: the MCP gate (OAuth), routing by token subject, the HTTP transport and the
    registrations of `@partyround/server-mcp`'s tools, resources and prompt
- `src/lib/core` — auth helpers for the room Durable Object
- `src/test-support` — the HTTP and MCP harnesses; fakes and fixtures re-exported from the
  server packages' `/testing` exports; `local-worker.ts` boots this Worker in workerd with local
  D1 (exported as `@partyround/cloudflare/local-worker` for `platforms/cloudflare/playtest`)

Import server code through each package's `exports` (`@partyround/server-room`,
`@partyround/server-library-contract`, ...), never by path.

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
- Compose layers once, in `src/lib/runtime/app-layer.ts`, and provide them at the edge (Worker,
  DO entry point). Server packages only depend on tags.

## Games and the WebSocket protocol

- Game rules live in `games/*` as pure state machines; the server never holds rules.
  See `docs/GAME_MODULES.md`.
- `room-do.ts` and the room host in `server/room/live/src/host` are thin: decode the `ClientMessage`,
  run the room machine's `transition`, persist the record (`RoomStore`, Effect SQL on the
  Durable Object's SQLite), broadcast a per-player `Snapshot` plus the events.
- Message schemas come from `@partyround/game-sdk` (`makeClientMessageSchema`,
  `makeServerMessageSchema`); never define ad-hoc message shapes in the server.
- Timers are data: transitions return `Schedule`/`Cancel` commands, the host keeps them in the
  record and fires them from the Durable Object alarm (`fireDueTimers`).

## Testing

- Mock dependencies with `Layer.succeed(Tag, stub)` — no import mocks, no `vi.mock` of internal modules.
- Write new tests with `@effect/vitest` (`it.effect`). Endpoint tests send real Requests through
  `makeTestApi` (`src/test-support/api-harness.ts`), which serves `PartyRoundApi` over fakes.
- Room host tests (in `server/room/live`) run on real SQLite through `room-host.test-support.ts` (node:sqlite behind the
  Durable Object `SqlStorage` interface).
