#!/usr/bin/env bash
# Sets up PartyRound's Proton Pass vaults, items and CI token in one run (docs/secrets.md).
#
# Run by the owner on the Mac, in a terminal tab (not with `!`), after `pp admin login`:
#
#   scripts/proton-setup.sh --dry-run   read-only checks and the plan; no pp admin call
#   scripts/proton-setup.sh             do it; a second run fills only what is still missing
#
# 1. scripts/proton-setup-worker.sh runs as _ppadmin inside `pp admin` (one Touch ID): it creates
#    the vaults and items, a Cloudflare deploy token through the Cloudflare API (with a
#    token-creating token from the Admin vault), the generated secrets, copies the App Store
#    Connect key, grants the agent, and names the fields it cannot fill.
# 2. Here, as the owner: Google AI keys with gcloud; for the Google OAuth secret and the Anthropic
#    keys, which no API creates, the page opens and a hidden prompt takes the paste.
# 3. The worker again (one Touch ID) stores them and checks every field; then scripts/ci-token.sh
#    issues the CI token into the `production` environment.
# No value is printed or passed as an argument outside the worker.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)

readonly AGENT_NAME=${AGENT_NAME:-Mac}
readonly CLOUDFLARE_ZONE="partyround.day"
readonly GOOGLE_PROJECT="partyround-519114"
readonly GOOGLE_OAUTH_CLIENT="911354911-u7rqc9m06a13vfsk29r6ukc5g1pf7eqq.apps.googleusercontent.com"
readonly GEMINI_SERVICE="generativelanguage.googleapis.com"
readonly OAUTH_CLIENT_URL="https://console.cloud.google.com/auth/clients/$GOOGLE_OAUTH_CLIENT\
?project=$GOOGLE_PROJECT"
readonly ANTHROPIC_KEYS_URL="https://platform.claude.com/settings/keys"
readonly CLOUDFLARE_TOKENS_URL="https://dash.cloudflare.com/profile/api-tokens"
readonly RELEASE_VAULT="PartyRound Release"
# `pp admin` itself, by full path: ~/.local/bin, where `pp` lives, is writable by agents.
readonly PP_ADMIN=/run/current-system/sw/bin/pp-admin

dry_run=0
case "${1:-}" in
  "") ;;
  --dry-run) dry_run=1 ;;
  *)
    echo "usage: $0 [--dry-run]" >&2
    exit 2
    ;;
esac

step() { printf '\n== %s\n' "$*"; }
note() { printf '   %s\n' "$*"; }
fail() {
  echo "   $*" >&2
  exit 1
}

# --- Tools --------------------------------------------------------------------------------------

check_tools() {
  local tool
  for tool in pp gh jq curl openssl open; do
    command -v "$tool" >/dev/null || fail "$tool is not installed"
  done
  gh auth status >/dev/null 2>&1 || fail "gh is not logged in: run gh auth login"
  [[ -x "$PP_ADMIN" ]] || fail "pp admin is not set up on this Mac (pp.admin.enable)"
  note "pp, gh (logged in), jq, curl, openssl, open, pp admin"
}

# gcloud is not in the fleet; without it on PATH, nix runs it for this run only.
gcloud_cmd() {
  if command -v gcloud >/dev/null; then
    gcloud "$@"
  else
    nix --extra-experimental-features 'nix-command flakes' run nixpkgs#google-cloud-sdk -- "$@"
  fi
}

# The pass-cli that holds the admin session; pp-admin names it only in its session script.
admin_pass_cli() {
  local session_script
  session_script=$(sed -n 's/^SESSION_SCRIPT="\(.*\)"$/\1/p' "$PP_ADMIN")
  sed -n 's/^PASS_CLI="\(.*\)"$/\1/p' "$session_script"
}

# --- The worker ---------------------------------------------------------------------------------

# _ppadmin cannot enter the repository, so the worker and its env file (settings only, no
# values) are copied to a world-readable temporary folder.
stage_worker() {
  work_dir=$(mktemp -d /tmp/partyround-setup.XXXXXX)
  trap 'rm -rf "$work_dir"' EXIT
  chmod 755 "$work_dir"
  cp "$root/scripts/proton-setup-worker.sh" "$work_dir/worker.sh"
  chmod 755 "$work_dir/worker.sh"
  printf 'AGENT_NAME=%s\nCLOUDFLARE_ZONE=%s\n' "$AGENT_NAME" "$CLOUDFLARE_ZONE" \
    >"$work_dir/worker.env"
  chmod 644 "$work_dir/worker.env"
  pass_cli=$(admin_pass_cli)
  [[ -n "$pass_cli" ]] || fail "cannot find the pass-cli of pp admin's session script"
}

run_worker() {
  "$PP_ADMIN" run --env-file "$work_dir/worker.env" -- "$work_dir/worker.sh" "$pass_cli" "$1"
}

# Shows the worker's lines and keeps its `ask` lines (field names only) for step 2.
prepare() {
  step "Proton Pass and Cloudflare (pp admin, one Touch ID)"
  asks="$work_dir/asks"
  : >"$asks"
  run_worker prepare | while IFS= read -r line; do
    if [[ "$line" == ask$'\t'* ]]; then
      printf '%s\n' "${line#ask$'\t'}" >>"$asks"
    else
      note "$line"
    fi
  done
}

# --- Values only the owner can supply -----------------------------------------------------------

# Waits for a paste; the value goes to stdout for the caller's variable only.
paste_secret() {
  local prompt=$1 value=""
  while [[ -z "$value" ]]; do
    read -r -s -p "   $prompt: " value </dev/tty
    echo >/dev/tty
  done
  printf '%s' "$value"
}

open_and_paste() {
  local url=$1 instruction=$2
  open "$url"
  note "$instruction" >/dev/tty
  paste_secret "Paste it here (hidden)"
}

ensure_gcloud_login() {
  local account
  account=$(gcloud_cmd auth list --filter=status:ACTIVE --format='value(account)' 2>/dev/null)
  if [[ -z "$account" ]]; then
    note "gcloud: signing in through the browser" >/dev/tty
    gcloud_cmd auth login --brief >/dev/tty 2>&1
  fi
}

billing_enabled() {
  [[ "$(gcloud_cmd billing projects describe "$1" --format='value(billingEnabled)' \
    2>/dev/null)" == True ]]
}

gemini_enabled() {
  [[ -n "$(gcloud_cmd services list --enabled --project "$1" \
    --filter="config.name=$GEMINI_SERVICE" --format='value(config.name)' 2>/dev/null)" ]]
}

# partyround-519114 when it has billing; otherwise the project that bills Gemini today.
choose_google_project() {
  local project
  if billing_enabled "$GOOGLE_PROJECT"; then
    printf '%s' "$GOOGLE_PROJECT"
    return
  fi
  for project in $(gcloud_cmd projects list --format='value(projectId)' 2>/dev/null); do
    if billing_enabled "$project" && gemini_enabled "$project"; then
      note "Google: $GOOGLE_PROJECT has no billing; using $project, which bills Gemini" >/dev/tty
      printf '%s' "$project"
      return
    fi
  done
  note "Google: no project bills Gemini; using $GOOGLE_PROJECT (free tier)" >/dev/tty
  printf '%s' "$GOOGLE_PROJECT"
}

key_name() {
  gcloud_cmd services api-keys list --project "$1" --filter="displayName=\"$2\"" \
    --format='value(name)' 2>/dev/null | head -n 1
}

# A key restricted to the Gemini API. gcloud's create output holds the key, so it goes to
# /dev/null; the key string is read once, into the caller's variable. A key of that name from an
# earlier run is reused.
google_ai_key() {
  local display=$1 project name
  ensure_gcloud_login
  project=$(choose_google_project)
  gcloud_cmd services enable "$GEMINI_SERVICE" apikeys.googleapis.com --project "$project" \
    >/dev/null 2>&1
  name=$(key_name "$project" "$display")
  if [[ -z "$name" ]]; then
    gcloud_cmd services api-keys create --project "$project" --display-name "$display" \
      --api-target="service=$GEMINI_SERVICE" >/dev/null 2>&1 \
      || fail "gcloud could not create the API key $display in $project"
    name=$(key_name "$project" "$display")
  fi
  note "Google AI key \"$display\" in $project (Gemini API only)" >/dev/tty
  gcloud_cmd services api-keys get-key-string "$name" --format='value(keyString)' 2>/dev/null
}

cloudflare_token_by_hand() {
  open_and_paste "$CLOUDFLARE_TOKENS_URL" "Create Token > Custom token: account Workers Scripts,\
 Workers R2 Storage, D1, Secrets Store, Workers Observability Edit, Account Settings Read; zone\
 $CLOUDFLARE_ZONE Zone Read, Workers Routes Edit. Copy the token."
}

# Prints the value for one asked field.
value_for() {
  local vault=$1 field=$2 stage
  stage=$([[ "$vault" == "$RELEASE_VAULT" ]] && echo production || echo "local development")
  case "$field" in
    GOOGLE_AI_API_KEY) google_ai_key "PartyRound $stage" ;;
    GOOGLE_CLIENT_SECRET)
      open_and_paste "$OAUTH_CLIENT_URL" \
        "Click \"Add secret\", copy the new secret (keep the old one until the deploy works)."
      ;;
    ANTHROPIC_API_KEY)
      open_and_paste "$ANTHROPIC_KEYS_URL" \
        "Click \"Create Key\", name it \"partyround-${stage// /-}\", copy the key."
      ;;
    CLOUDFLARE_API_TOKEN) cloudflare_token_by_hand ;;
    *) paste_secret "$field for $vault (no source found)" ;;
  esac
}

# Builds [{vault, item, field, value}] with every value passed through jq's environment.
collect() {
  local vault item field
  entries='[]'
  step "Values only you can supply"
  if [[ ! -s "$asks" ]]; then
    note "none"
    return
  fi
  # The list is read on fd 3: gcloud and the prompts may read stdin.
  while IFS=$'\t' read -r -u 3 vault item field; do
    note "$vault / $item / $field"
    entries=$(VALUE=$(value_for "$vault" "$field") jq -c --arg vault "$vault" --arg item "$item" \
      --arg field "$field" '. + [{vault: $vault, item: $item, field: $field, value: env.VALUE}]' \
      <<<"$entries")
  done 3<"$asks"
}

store() {
  step "Store and check (pp admin, one Touch ID)"
  local status=0
  run_worker store <<<"$entries" | sed 's/^/   /' || status=$?
  unset entries
  return "$status"
}

# --- Dry run ------------------------------------------------------------------------------------

dry_run_cloudflare() {
  local account zone groups missing
  # The header file holds the agent's token for curl -H @file; the EXIT trap removes it.
  header=$(mktemp)
  trap 'rm -f "$header"' EXIT
  export PROTON_PASS_AGENT_REASON="proton-setup dry run: Cloudflare read-only checks"
  if ! { printf 'Authorization: Bearer '; pp item view "pass://Agents/Cloudflare/API_TOKEN"; } \
    >"$header" 2>/dev/null; then
    note "no Agents/Cloudflare token to check with; skipped"
    return
  fi
  local api=https://api.cloudflare.com/client/v4
  for account in $(curl -sS -H @"$header" "$api/accounts" | jq -r '.result[]?.id'); do
    if curl -sS -H @"$header" "$api/accounts/$account/workers/scripts" \
      | jq -e '[.result[]?.id] | index("partyround-api") != null' >/dev/null; then
      break
    fi
    account=""
  done
  found_or_not "account that runs partyround-api" "${account:-}"
  zone=$(curl -sS -H @"$header" "$api/zones?name=$CLOUDFLARE_ZONE" \
    | jq -r '.result[0].id // empty')
  found_or_not "zone $CLOUDFLARE_ZONE" "$zone"
  groups=$(curl -sS -H @"$header" "$api/accounts/$account/tokens/permission_groups")
  missing=$(jq -r '["Workers Scripts Write","Workers R2 Storage Write","D1 Write",
    "Secrets Store Write","Workers Observability Write","Account Settings Read","Zone Read",
    "Workers Routes Write"] - [.result[]?.name] | join(", ")' <<<"$groups")
  if [[ -z "$missing" ]]; then
    note "all 8 permission groups of the deploy token exist"
  else
    note "unknown permission groups: $missing"
  fi
}

found_or_not() {
  if [[ -n "$2" ]]; then
    note "$1: found"
  else
    note "$1: NOT found"
  fi
}

dry_run_google() {
  if command -v gcloud >/dev/null; then
    note "gcloud on PATH"
  else
    note "gcloud not on PATH; the run uses: nix run nixpkgs#google-cloud-sdk ($(nix \
--extra-experimental-features 'nix-command flakes' eval --raw nixpkgs#google-cloud-sdk.version \
2>/dev/null || echo 'version unknown'))"
  fi
  note "then: gcloud auth login if needed; billing check on $GOOGLE_PROJECT (else the project"
  note "that bills Gemini); enable $GEMINI_SERVICE and apikeys; keys \"PartyRound production\""
  note "and \"PartyRound local development\", restricted to $GEMINI_SERVICE"
}

dry_run_github() {
  local repo
  repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
  if gh api "repos/$repo/environments/production" >/dev/null 2>&1; then
    note "$repo: environment production exists"
  else
    note "$repo: environment production is created by ci-token.sh"
  fi
}

dry_run() {
  step "Tools"
  check_tools
  pass_cli=$(admin_pass_cli)
  note "pp admin's pass-cli: ${pass_cli:-NOT FOUND}"
  step "Cloudflare (read-only, with the agent's token)"
  dry_run_cloudflare
  step "Google AI keys"
  dry_run_google
  step "GitHub"
  dry_run_github
  step "Plan"
  cat <<EOF
   pp admin #1  vaults PartyRound, PartyRound Release; items (missing fields only):
                PartyRound Release / Deploy Production
                  CLOUDFLARE_API_TOKEN    new token partyround-deploy-production via the API,
                                          from the Admin vault's token-creating Cloudflare token
                  CLOUDFLARE_ACCOUNT_ID   the account that runs partyround-api
                  BETTER_AUTH_SECRET      openssl rand -base64 32 (signs every user out)
                  DIAGNOSTIC_TOKEN        openssl rand -hex 32
                  GOOGLE_CLIENT_SECRET    asked (step 2)
                  ANTHROPIC_API_KEY       asked (step 2): text, Claude Haiku 5.5
                  GOOGLE_AI_API_KEY       asked (step 2): images, Gemini
                PartyRound / Local Development
                  BETTER_AUTH_SECRET      openssl rand -base64 32
                  ANTHROPIC_API_KEY, GOOGLE_AI_API_KEY   asked (step 2)
                PartyRound / TestFlight
                  ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_CONTENT   copied from Memoxia / TestFlight
                agent $AGENT_NAME: viewer on PartyRound
   step 2       GOOGLE_AI_API_KEY: gcloud, as above
                GOOGLE_CLIENT_SECRET: opens $OAUTH_CLIENT_URL
                  "Click Add secret, copy the new secret", hidden paste
                ANTHROPIC_API_KEY: opens $ANTHROPIC_KEYS_URL
                  "Click Create Key, name it partyround-production / -local-development", paste
                CLOUDFLARE_API_TOKEN, only if no token creator: opens $CLOUDFLARE_TOKENS_URL
   pp admin #2  store them; ok/MISSING for every field
   ci-token.sh  CI token into the production environment, as below:
EOF
  "$root/scripts/ci-token.sh" --dry-run | sed 's/^/                /'
}

main() {
  if [[ "$dry_run" == 1 ]]; then
    dry_run
    return
  fi
  step "Tools"
  check_tools
  stage_worker
  prepare
  collect
  store || fail "Some fields are still missing (above); run this script again to fill them."
  step "CI token (scripts/ci-token.sh)"
  "$root/scripts/ci-token.sh"
  step "Done"
  note "Tell the agent: run pnpm secrets:check, then merge pull request #202."
}

main
