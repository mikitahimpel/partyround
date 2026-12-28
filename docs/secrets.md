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

Each field is a hidden custom field named exactly like the variable:

- `PartyRound/Local Development`: `BETTER_AUTH_SECRET`, `ANTHROPIC_API_KEY`, `GOOGLE_AI_API_KEY`;
  optional `DIAGNOSTIC_TOKEN`, `GOOGLE_CLIENT_SECRET` (uncomment them in `.env.pass`).
- `PartyRound/TestFlight`: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_CONTENT` (the `.p8`, base64).
- `PartyRound Release/Deploy Production`: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`,
  `BETTER_AUTH_SECRET`, `DIAGNOSTIC_TOKEN`, `GOOGLE_CLIENT_SECRET`, `ANTHROPIC_API_KEY`; optional
  `GOOGLE_AI_API_KEY`.

Text generation uses Claude Haiku 5.5 (`ANTHROPIC_API_KEY`); pictures use Gemini
(`GOOGLE_AI_API_KEY`), so without that key only picture generation is off.

## Setup

`scripts/proton-setup.sh` (the owner, in a terminal tab after `pp admin login`) fills everything
in one run, and a second run fills only what is still missing. `--dry-run` runs the read-only
checks (tools, the Cloudflare account, zone and permission groups, gcloud, GitHub) and prints the
plan without touching the admin session.

- `scripts/proton-setup-worker.sh` runs inside `pp admin run` as `_ppadmin` (one Touch ID): it
  creates the vaults and items, generates `BETTER_AUTH_SECRET` and `DIAGNOSTIC_TOKEN` with
  openssl, copies the App Store Connect key from `Memoxia/TestFlight`, gives the agent viewer
  access to `PartyRound`, and creates `CLOUDFLARE_API_TOKEN` through the Cloudflare API with the
  Admin vault's token-creating Cloudflare token: a user token named
  `partyround-deploy-production`, limited to the account that runs `partyround-api` (Workers
  Scripts, Workers R2 Storage, D1, Secrets Store and Workers Observability Write; Account
  Settings Read) and the zone `partyround.day` (Zone Read, Workers Routes Write).
- As the owner: `GOOGLE_AI_API_KEY` with `gcloud services api-keys create`, restricted to
  `generativelanguage.googleapis.com`, in `partyround-519114` when it has billing, else in the
  project that bills Gemini (gcloud runs through `nix run nixpkgs#google-cloud-sdk` when it is
  not installed). No API creates a Google OAuth client secret or an Anthropic API key (the Admin
  API only lists and updates keys), so for `GOOGLE_CLIENT_SECRET` and `ANTHROPIC_API_KEY` the
  script opens the page, says what to click, and takes the paste at a hidden prompt.
- The worker again (one Touch ID) stores those and prints ok or MISSING for every field; then
  `scripts/ci-token.sh` issues the CI token.

## CI

The `production` environment has one secret, `PROTON_PASS_PERSONAL_ACCESS_TOKEN`: a read-only
token (`partyround-ci-production`) with viewer access to `PartyRound Release`. Only `main` may run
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
