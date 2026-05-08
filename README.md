# PartyRound

A SvelteKit and Cloudflare app for live party games. The web app, Hono API, Durable Object room runtime, Drizzle/D1 schema, and shared schema package live in this pnpm workspace.

## Prerequisites

- pnpm 11.x
- Bun 1.x for the Alchemy v2 CLI
- Node.js 22+ for the pinned pnpm runtime
- Cloudflare/Alchemy access for deployed environments

## Setup

```bash
pnpm install
```

Optional AI features use worker secrets. The server selects the AI provider from the configured
key: `GOOGLE_AI_API_KEY` uses Gemini, `ANTHROPIC_API_KEY` uses Claude, and Google is preferred
when both are present.

- `BETTER_AUTH_SECRET` for stable session signing in real environments
- `BETTER_AUTH_URL` for the deployed app origin, for example `https://partyround.app`
- `BETTER_AUTH_TRUSTED_ORIGINS` for additional browser origins, as a comma-separated list
- `GOOGLE_AI_API_KEY` for quiz and role generation
- `ANTHROPIC_API_KEY` as the fallback AI provider

Without an AI key, the core room and game flows still build and run, while AI generation endpoints return service unavailable. Set `BETTER_AUTH_SECRET` before inviting real users.

## Development

```bash
pnpm dev
```

Alchemy starts the Cloudflare/SvelteKit stack and binds D1, R2, and the room Durable Object. The local workerd entrypoint is printed by the dev server, typically `http://localhost:1337`.

For a plain Vite frontend server:

```bash
pnpm dev:vite
```

## Checks

Run the full gate before shipping:

```bash
pnpm check
pnpm test
pnpm --filter @partyround/web exec svelte-check --tsconfig ./tsconfig.json
pnpm --filter @partyround/schema exec tsc -p tsconfig.json --noEmit
pnpm --filter @partyround/db exec tsc -p tsconfig.json --noEmit
pnpm --filter @partyround/server exec tsc -p tsconfig.json --noEmit
pnpm build
pnpm audit --prod --audit-level low
```

## CI/CD

GitHub Actions runs the full quality gate on pull requests, pushes to `main`, and manual dispatches. A production deploy runs after CI succeeds on `main`, or from the manual Deploy workflow.

Configure these repository secrets before using deployment:

- `CLOUDFLARE_API_TOKEN` for Alchemy/Cloudflare authentication
- `CLOUDFLARE_ACCOUNT_ID` to pin the Cloudflare account used by CI

The deploy workflow also forwards optional runtime worker secrets listed in Setup above when they
exist as GitHub secrets. Add `GOOGLE_AI_API_KEY` to deploy Gemini-backed AI generation, or
`ANTHROPIC_API_KEY` to deploy Claude-backed generation.

## Database

Generate migrations after schema edits:

```bash
pnpm db:generate
```

Local D1 is managed through the Cloudflare/Alchemy dev flow. The app expects these bindings:

- `DB` for D1
- `IMAGES` for R2-generated assets
- `ROOM_DO` for live room state

## Structure

```text
apps/web                 SvelteKit UI and Cloudflare adapter
apps/server              Hono routes, auth, AI, and room Durable Object
packages/server/db       Drizzle schema and database layers
packages/shared/schema   Shared validation and game schemas
```
