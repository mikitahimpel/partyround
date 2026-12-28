# Cloudflare deploy

The Alchemy stack for PartyRound and the checks around it (`@partyround/cloudflare-deploy`).

| File                         | What it does                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `alchemy.run.ts`             | The stack: D1, R2, the API Worker with its Durable Objects, and the web Worker.      |
| `src/production-config.ts`   | The production auth check, as an Effect `Config`.                                    |
| `src/d1-migrations.ts`       | Reads the D1 migrations, checks them against `d1-migrations.lock.json`, stages them. |
| `src/check-d1-migrations.ts` | CI's migration check (`check:migrations`).                                           |
| `src/smoke.ts`               | The post-deploy smoke check (`smoke`).                                               |

## What runs where

From the repository root (Alchemy resolves the stack's paths against the working directory):

- `pnpm dev`, `pnpm run deploy`, `pnpm destroy`: `alchemy dev|deploy|destroy` on this stack
  (`pnpm deploy` without `run` is pnpm's own command).
- `pnpm auth:cloudflare`: add the Cloudflare profile Alchemy deploys with.
- `pnpm db:generate`: drizzle-kit writes a new migration into `server/db/src/migrations/d1`.

CI (`.github/workflows/ci.yml`, "Check deployment safeguards") runs
`pnpm --filter @partyround/cloudflare-deploy check:migrations` and the `deploy` vitest project.

The deploy workflow (`.github/workflows/deploy.yml`) runs after CI passes on `main`:

1. `.github/actions/proton-pass-env` loads `.env.deploy.pass` and `.env.production.pass` from the
   `PartyRound Release` vault ([docs/secrets.md](../../../docs/secrets.md)); then
   `alchemy state bootstrap` and `alchemy deploy ... --stage production --adopt --yes`.
2. The stack first reads `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` through `productionAuthConfig`.
   On the `production` stage a missing, short, padded or placeholder secret, or a URL that is not
   public HTTPS, fails the run with a `ConfigError` listing every problem, before anything changes.
3. The D1 resource applies pending migrations; the Worker that binds the database waits for it, so
   a failed migration stops the deploy before new code ships.
4. `pnpm --filter @partyround/cloudflare-deploy smoke` fetches the home page (from
   `PRODUCTION_WEB_URL`, else `BETTER_AUTH_URL`) and checks its status and security headers, with
   three retries. Alchemy 2 has no post-deploy hook, so this stays a workflow step.

## D1 migrations

Alchemy applies them (`migrations` on `Cloudflare.D1.Database`), on every deploy and in `pnpm dev`
against the local simulator. The files stay in `server/db/src/migrations/d1`, where drizzle-kit
writes them and the server tests read them. drizzle-kit 0.x keeps a `meta/_journal.json` there,
which Alchemy refuses, so the stack copies the `.sql` files alone into `.d1-migrations/`
(gitignored) after checking them against the lock, and points the resource at that copy.

Bookkeeping lives in `__alchemy_migrations`, keyed by file name with each file's SHA-256. Alchemy
fails a deploy when an applied file was edited or deleted, or when a new file sorts before an
applied one.

To add a migration: change the schema in `server/db`, run `pnpm db:generate`, and append the new
file's name and SHA-256 to `d1-migrations.lock.json`. Never edit or rename a locked file.

### The move from Wrangler's ledger

Production was migrated by a custom script through Wrangler's `d1_migrations` table, which held all
seven files up to `0006_images.sql`. On its first deploy with `migrations`, Alchemy finds no
`__alchemy_migrations`, reads `d1_migrations` (recognised by its integer `id`, `name` and
`applied_at` columns), matches every row to a local file by name, takes the hash from that file,
and copies the rows into `__alchemy_migrations` in one batch. A row with no local file stops the
deploy. Nothing is re-run, and `d1_migrations` is left as it was, never written again.

That conversion is one way: do not run `wrangler d1 migrations apply` against this database, and
do not bring back the old script. Both read the frozen `d1_migrations` and would re-run every
migration Alchemy applied after the move.

A brand-new stage needs nothing first: Alchemy creates its database and applies every migration.
