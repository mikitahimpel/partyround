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

- `PartyRound/Local Development`: `BETTER_AUTH_SECRET`, `GOOGLE_AI_API_KEY`; optional
  `ANTHROPIC_API_KEY`, `DIAGNOSTIC_TOKEN`, `GOOGLE_CLIENT_SECRET` (uncomment them in `.env.pass`).
- `PartyRound/TestFlight`: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_CONTENT` (the `.p8`, base64).
- `PartyRound Release/Deploy Production`: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`,
  `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `DIAGNOSTIC_TOKEN`, `GOOGLE_AI_API_KEY`; optional
  `ANTHROPIC_API_KEY`.

Where the values come from:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare user API token limited to the PartyRound account, with the
  permission groups of the deploy token it replaces (Alchemy deploys Workers, the custom domain,
  D1, R2 and its state store with it). `CLOUDFLARE_ACCOUNT_ID`: the dashboard's account home.
- `BETTER_AUTH_SECRET`: `openssl rand -base64 32` (at least 32 characters, no whitespace; the
  deploy refuses a weak one). Replacing it signs every user out.
- `GOOGLE_CLIENT_SECRET`: Google Cloud Console → project PartyRound (`partyround-519114`) →
  Google Auth Platform → Clients → PartyRound web. The client ID is the plain `GOOGLE_CLIENT_ID`
  in `.env.production.pass`.
- `DIAGNOSTIC_TOKEN`: `openssl rand -hex 32`; it opens `/diagnostics/auth`.
- `GOOGLE_AI_API_KEY`: Google AI Studio → API keys. `ANTHROPIC_API_KEY`: Anthropic Console →
  API keys; the server uses Claude only when no Gemini key is set.
- `ASC_*`: the team-wide App Store Connect API key (Admin role), Users and Access → Integrations
  → Team Keys.

## Setup

`scripts/proton-setup.sh` (the owner, in a terminal tab after `pp admin login`; `--dry-run`
prints the plan) creates both vaults and the three items, skipping what exists. It generates the
auth secret and the diagnostic token, copies the Cloudflare token and account from
`Agents/Cloudflare` and the App Store Connect key from `Memoxia/TestFlight`, asks at a hidden
prompt for the Google OAuth secret and the AI keys, gives the agent viewer access to
`PartyRound`, and ends with `scripts/ci-token.sh`.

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
