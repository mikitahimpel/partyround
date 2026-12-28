# PartyRound

A SvelteKit and Cloudflare app for live party games. The web app, Hono API, Durable Object room runtime, Drizzle/D1 schema, and shared schema package live in this pnpm workspace.

## Prerequisites

- Nix with flakes: `nix develop` (or `direnv allow`) gives Node 26 and pnpm 11 from `flake.nix`
- Cloudflare/Alchemy access for deployed environments

## Setup

```bash
pnpm install
```

Secrets come from Proton Pass: `pnpm dev` runs Alchemy through
`pp run --env-file .env.pass`, which resolves the `pass://PartyRound/Local Development/...`
references (vaults, items and CI: [docs/secrets.md](docs/secrets.md)). Plain local settings go in
`.env`:

```bash
cp .env.example .env
```

AI features use worker secrets: `ANTHROPIC_API_KEY` writes text with Claude Haiku 5.5, and
`GOOGLE_AI_API_KEY` draws pictures with Gemini (it writes text only where no Anthropic key is set).

- `BETTER_AUTH_SECRET` for stable session signing in real environments
- `BETTER_AUTH_URL` for the deployed app origin, `https://partyround.day/api/auth` in production
- `BETTER_AUTH_TRUSTED_ORIGINS` for additional browser origins, as a comma-separated list
- `ANTHROPIC_API_KEY` for quiz and role generation
- `GOOGLE_AI_API_KEY` for pictures; without it the editors hide "Draw picture"

Without an AI key, the core room and game flows still build and run, while AI generation endpoints return service unavailable. Set `BETTER_AUTH_SECRET` before inviting real users.

## Development

```bash
pnpm dev
```

Alchemy loads the root `.env` automatically for plain local settings; secrets come from
`.env.pass`.
Run `pnpm auth:cloudflare` once to add Cloudflare to your Alchemy profile.

Alchemy starts the API Worker with D1, R2, and the room Durable Object on
`http://localhost:1337`, then runs the SvelteKit Vite dev server with HMR on
`http://localhost:5173`. Browser requests to `/api/*` are proxied from Vite to the local API
Worker, so the web app stays same-origin during development.

For a frontend-only Vite server without the Alchemy API/bindings:

```bash
pnpm dev:vite
```

## Checks

Run the full gate before shipping, with `nix run .#gate` or by hand:

```bash
pnpm vpr check
pnpm vpr typecheck
pnpm vpr test
pnpm vpr build
pnpm audit --prod --audit-level low
```

Each task is declared in `vite.config.ts` under `run.tasks` and cached by Vite+ — re-runs without source changes replay from cache, locally and in CI.

## CI/CD

GitHub Actions runs the full quality gate on pull requests, pushes to `main`, and manual dispatches. A production deploy runs after CI succeeds on `main`, or from the manual Deploy workflow.

The deploy workflow reads every secret from Proton Pass with the `production` environment's one
GitHub secret, `PROTON_PASS_PERSONAL_ACCESS_TOKEN` ([docs/secrets.md](docs/secrets.md)).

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
contracts/   schema, design tokens and the HTTP protocol, one package per feature
server/      backend logic per feature (room, library, images, ai, display, auth, mcp), the db
client/      session atoms and the big-screen models, framework-free
games/       the game SDK, each game, and the registry
platforms/   cloudflare (Worker, Durable Objects, deploy), web (SvelteKit), tvos (Apple TV)
```

The layout and its dependency rules are in [docs/architecture.md](docs/architecture.md).
