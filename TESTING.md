# Testing

PartyRound has three test surfaces, each tuned to a different layer of the stack:

| Surface            | Tool                               | Where it runs               | What it covers                                                                                                                     |
| ------------------ | ---------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Unit + integration | Vitest                             | jsdom (web) / node (server) | Individual components, services, repos, and full game-mode flows with mocked repos.                                                |
| Component flow     | Vitest + `@testing-library/svelte` | jsdom                       | Multi-component scenarios — lobby host-vs-attendee, room-create form interactions, per-phase rendering of Who Am I and Quiz games. |
| End-to-end         | Playwright                         | real browser + `pnpm dev`   | Two browser contexts (host + attendee) driving the full WebSocket-synced journey against the actual Cloudflare-emulated stack.     |

## Quick reference

```bash
# all vitest (server + web) — fast inner loop
pnpm vpr test

# Playwright e2e — needs the full local stack
pnpm test:e2e

# both
pnpm test:all
```

Individual file:

```bash
pnpm vpr test apps/web/src/lib/modules/game/core/lobby-phase.flow.test.ts
pnpm vpr test apps/server/src/lib/modules/game/flows/quiz-flow.integration.test.ts
```

CI runs `pnpm vpr test` automatically. E2e is opt-in (see [CI section](#ci) below).

## Vitest

Configuration lives in `vite.config.ts` (root) with two projects — `server` (matches `apps/server/src/**/*.test.ts`) and the web app's own `apps/web/vitest.config.ts`. Both share the workspace's Vite plugins so SvelteKit + paraglide compile transparently.

### Server tests

- **Unit tests** (`*-service.test.ts`, `*-repository.test.ts`, `engine/*.test.ts`) — exercise a single tag's behavior with `Layer.succeed(Tag, stub)` mocks. No real DB.
- **Integration tests** (`integration.test.ts`, `flows/*.integration.test.ts`) — drive `handleConnect` + `handleWsMessage` end-to-end with Layer-mocked repos. The `flows/` files cover full mode lifecycles:
  - `flows/who-am-i-flow.integration.test.ts` — connect → ready → start → setup-role-name → guess → round-ended.
  - `flows/quiz-flow.integration.test.ts` — connect → ready → start → configure-quiz → submit-answer → round-ended, plus team mode.

Use `Effect.runPromise` (or `Effect.runPromiseExit` when asserting on failures). Don't `vi.mock` internal modules — inject dependencies via Effect layers.

### Web tests

- **Component tests** (`<component>.test.ts`) — use a co-located `<component>.test-wrapper.svelte` that injects the needed contexts (ApiClient, WsClient, SessionStore, game contexts) and renders the component under test.
- **Flow tests** (`*.flow.test.ts`) — same shape, but cover multi-phase or multi-component behavior. They use the shared `GameTestHarness` (see below) so each test only needs to pass a seed.

Patterns enforced by `apps/web/CLAUDE.md`:

- Use `@testing-library/svelte`. Query by role/label first, by text second; avoid CSS selectors.
- No import mocks — inject dependencies through Svelte context.
- Imports go through module `index.ts`, never internals.

### `GameTestHarness`

`apps/web/src/lib/testing/game-test-harness.svelte` is a wrapper component that sets all seven game contexts (`Players`, `GameState`, `Roles`, `Questions`, `Answers`, `Teams`, `Actions`) with TanStack DB collections built from a static seed. It also provides a `QueryClientProvider` so components that use `createMutation` / `createQuery` work out of the box.

Use it from a test wrapper:

```svelte
<!-- who-am-i-game.test-wrapper.svelte -->
<script lang="ts">
  import { GameTestHarness, type GameTestSeed } from "$lib/testing";
  import WhoAmIGame from "./who-am-i-game.svelte";

  let { status, isAdmin = false, seed = {}, sendAction = () => {} } = $props();
</script>

<GameTestHarness {seed} {sendAction}>
  <WhoAmIGame {status} {isAdmin} />
</GameTestHarness>
```

```ts
// who-am-i-game.flow.test.ts
render(WhoAmIGameWrapper, {
  props: {
    status: "round-ended",
    isAdmin: true,
    seed: {
      userId: "u1",
      players: [...],
      gameState: { id: 1, status: "round-ended", activeRound: 1, ... },
      roles: [...],
    },
  },
});
```

The harness collections complete their sync immediately (no WebSocket, no fetch) — tests stay synchronous and don't need to await readiness.

### Setup file

`apps/web/vitest-setup.ts` adds two test-environment shims:

- `vi.mock("canvas-confetti", ...)` because jsdom's canvas has no 2D context (the rAF loop throws after unmount).
- `HTMLElement.prototype.animate` polyfill because jsdom doesn't implement it and Svelte's `transition:slide` / `transition:fade` call it.

## Playwright e2e

`e2e/` holds Playwright tests that match `*.e2e.ts`. They run serially (the `fullyParallel: false` + `workers: 1` in `playwright.config.ts`) because multiplayer scenarios share state via Durable Objects.

Each scenario spins up two browser contexts in the same test — one for the host, one for the attendee — and asserts that state changes broadcast by the WebSocket appear on both clients.

See `e2e/README.md` for the run instructions and per-scenario details.

## CI

`.github/workflows/ci.yml` runs on every pull request and push to `main`. The pipeline:

1. `pnpm vpr check` — format + lint (`vp check`).
2. `pnpm vpr typecheck` — svelte-check + `tsc --noEmit` for every TS workspace.
3. `pnpm vpr test` — full vitest suite (server + web projects).
4. `pnpm vpr build` — production build for every package.
5. `pnpm audit --prod --audit-level low` — advisory check.

Playwright e2e is **not** in the default CI run because it needs Cloudflare credentials in `.env` (better-auth secrets) and an AI model key (Anthropic/Google) for the `configure-quiz` step. Add a separate job with those secrets to enable it — see `e2e/README.md`.

## Writing a new test

1. Co-locate it next to the source file as `<file>.test.ts`. For flow tests use `<file>.flow.test.ts`.
2. If the component needs contexts, write a `<file>.test-wrapper.svelte` that sets up the contexts (or uses `GameTestHarness`) and renders the component.
3. Use `@testing-library/svelte` queries. Prefer `getByRole({ name })` over CSS or text.
4. For server tests, mock dependencies with `Layer.succeed(Tag, stub)`. Compose layers at the test edge.
5. Run `pnpm vpr test path/to/file.test.ts` to iterate.
