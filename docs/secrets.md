# Secrets

Every secret lives in Proton Pass and is named by a `pass://<vault>/<item>/<field>` reference in a
committed template. Never copy a value into a GitHub secret, a `.env` file or a chat. Public
settings (URLs, the Google OAuth client ID) are plain values in the same templates.

## Vaults

- `PartyRound`: the agent session (`pp run`) and the owner, for local development and TestFlight.
- `PartyRound Release`: the owner's admin session (`pp admin`) and the `production` GitHub
  environment.

Production credentials can deploy, sign every session and reach paid APIs, so agents never read
them; production deploys only from CI.

## Templates and items

- `.env.pass`, for `pnpm dev`: item `PartyRound/Local Development`.
- `platforms/tvos/release/.env.testflight.pass`, for `pnpm --filter tvos release`: item
  `PartyRound/TestFlight`.
- `platforms/cloudflare/deploy/.env.deploy.pass`, for the Deploy and Image sweep workflows, and
  `platforms/cloudflare/deploy/.env.production.pass`, for the Deploy workflow (Alchemy sets each
  name as a Worker secret): item `PartyRound Release/Deploy Production`.
- `platforms/cloudflare/playtest/.env.playtest.pass`, for the production playtest after a deploy
  (docs/operations.md): the same item.

Each field is a hidden custom field named exactly like the variable:

- `PartyRound/Local Development`: `BETTER_AUTH_SECRET`; optional `ANTHROPIC_API_KEY`,
  `GOOGLE_AI_API_KEY`, `DIAGNOSTIC_TOKEN`, `GOOGLE_CLIENT_SECRET` (uncomment them in `.env.pass`).
- `PartyRound/TestFlight`: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_CONTENT` (the `.p8`, base64).
- `PartyRound Release/Deploy Production`: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`,
  `BETTER_AUTH_SECRET`, `DIAGNOSTIC_TOKEN`, `GOOGLE_CLIENT_SECRET`; optional `ANTHROPIC_API_KEY`
  (text; without it Gemini writes) and `GOOGLE_AI_API_KEY` (pictures); for the production
  playtest, `SMOKE_HOST_EMAIL` and `SMOKE_HOST_PASSWORD`.

Account email needs no secret: it goes through a Cloudflare `send_email` binding, and its
settings (`EMAIL_FROM`, `EMAIL_SENDING_ZONE_ID`) are public values in the templates
(docs/email.md).

Text generation uses Claude Haiku 5.5 (`ANTHROPIC_API_KEY`); pictures use Gemini
(`GOOGLE_AI_API_KEY`), so without that key only picture generation is off.

## Setup

The existing production values move from GitHub secrets into Proton Pass; nothing is typed by
hand except the Anthropic key, which existed nowhere.

1. `scripts/proton-setup.sh` (the owner, in a terminal tab after `pp admin login`; `--dry-run`
   lists the GitHub secrets it expects and the plan). Its worker,
   `scripts/proton-setup-worker.sh`, runs inside `pp admin run` as `_ppadmin` (one Touch ID) and
   creates the vaults and items, a local `BETTER_AUTH_SECRET`, the App Store Connect key copied
   from `Memoxia/TestFlight`, and the agent's viewer access to `PartyRound`. It opens the
   Anthropic Console for the production `ANTHROPIC_API_KEY` (hidden paste; Enter skips), runs
   `scripts/ci-token.sh` ("PartyRound CI"), and stores the one-day editor token "PartyRound
   migration" as `PROTON_MIGRATION_TOKEN` in the `production` environment. A rerun fills only
   what is missing.
2. The **Migrate secrets** workflow (`.github/workflows/migrate-secrets.yml`, dispatched from
   `main`) writes each GitHub secret into `PartyRound Release / Deploy Production`, keeps fields
   that already have a value, and lists the field names it wrote. It compares `BETTER_AUTH_URL`
   and `GOOGLE_CLIENT_ID` with the committed values instead of storing them.
3. After a deploy from Proton Pass works, the GitHub secrets, `PROTON_MIGRATION_TOKEN` and the
   workflow are deleted.

## CI

The `production` environment has one secret, `PROTON_PASS_PERSONAL_ACCESS_TOKEN`: a read-only
token ("PartyRound CI") with viewer access to `PartyRound Release`. Only `main` may run
jobs in that environment. The owner creates and renews it yearly with `scripts/ci-token.sh`, in a
terminal tab after `pp admin login`. `.github/actions/proton-pass-env` resolves the templates'
references with it, masks each value, and fails the job on a missing field unless the workflow
lists the name under `optional`.

## Checks

- `pnpm secrets:check`: every `PartyRound` reference, with the agent session; prints ok or
  MISSING, never a value.
- A deploy run's "Load secrets from Proton Pass" step lists every `PartyRound Release` name as
  loaded, set from the env file, or not found.

## Adding a secret

Add the field to the vault item, the reference to the template, and, for a Worker setting, the
name to `workerSecretNames` in `platforms/cloudflare/deploy/alchemy.run.ts`.
