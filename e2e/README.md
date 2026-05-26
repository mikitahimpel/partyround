# E2E tests

Playwright happy-path scenarios that drive the real Cloudflare-emulated stack with two browser contexts (host + attendee) and verify the WebSocket-synced game state on both sides.

## Run locally

```bash
# Option A — let Playwright start the dev server
pnpm test:e2e

# Option B — run dev server yourself, point Playwright at it
pnpm dev                                                  # terminal 1
PLAYWRIGHT_SKIP_WEB_SERVER=1 pnpm test:e2e               # terminal 2

# Point at a different host (e.g. preview deployment)
PLAYWRIGHT_BASE_URL=https://my-preview.example.com pnpm test:e2e
```

The `pnpm dev` server needs Cloudflare credentials in `.env` (better-auth secrets, Anthropic / Google API keys). The `quiz.e2e.ts` scenario requires an AI model key because it triggers `configure-quiz` which generates questions via the LLM.

## Scenarios

- **`who-am-i.e2e.ts`** — host signs up → creates Who Am I room → attendee joins via `/join/[code]` → both ready → host starts → both submit roles → the active player guesses → round-ended.
- **`quiz.e2e.ts`** — host signs up → creates Quiz room (FFA) → attendee joins → both ready → host generates + accepts quiz → both answer → scoreboard renders.

## CI

These tests are not currently wired into the regular CI pass because they need Cloudflare emulation + AI API keys. To enable, add a separate `e2e` job that sets the secrets and runs `pnpm test:e2e`.
