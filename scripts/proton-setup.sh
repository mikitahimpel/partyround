#!/usr/bin/env bash
# Sets up PartyRound's Proton Pass vaults, items and CI token (docs/secrets.md), once.
#
# Run by the owner on the Mac, in a terminal tab (not with `!`), after `pp admin login` and with
# `gh` logged in. Every Proton call goes through `pp admin`, which asks for Touch ID each time.
#
#   scripts/proton-setup.sh --dry-run   the plan; no Proton or GitHub call
#   scripts/proton-setup.sh             do it
#
# It creates the vaults "PartyRound" and "PartyRound Release" and their items, skipping any vault
# or item that already exists (an existing item is left as it is, even when a field is missing).
# Values are generated with openssl, copied from items the owner already has, or typed at a hidden
# prompt. A value goes from a shell variable through stdin into `pp admin item create`; it is never
# printed or passed as an argument. Finally it gives the agent session viewer access to
# "PartyRound" and runs scripts/ci-token.sh for the `production` environment's token.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)

dev_vault="PartyRound"
release_vault="PartyRound Release"
deploy_item="Deploy Production"
local_item="Local Development"
testflight_item="TestFlight"
section="Secrets"

# Values the owner already keeps in Proton Pass.
cloudflare_source_vault="Agents"
cloudflare_source_item="Cloudflare"
asc_source_vault="Memoxia"
asc_source_item="TestFlight"

# The agent session (`pp info` shows "[Agent] Mac").
agent_name=${AGENT_NAME:-Mac}

# better-auth needs at least 32 characters; 32 random bytes in base64 are 44.
auth_secret_bytes=32
diagnostic_token_bytes=32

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

admin() { pp admin "$@"; }

print_plan() {
  cat <<EOF
Plan (nothing is changed by --dry-run):

1. Vaults: create "$dev_vault" and "$release_vault" unless they exist.
2. "$release_vault" / "$deploy_item" (skipped if it exists), hidden fields:
     CLOUDFLARE_API_TOKEN   copied from $cloudflare_source_vault/$cloudflare_source_item API_TOKEN
     CLOUDFLARE_ACCOUNT_ID  copied from $cloudflare_source_vault/$cloudflare_source_item ACCOUNT_ID
                            (checked against the Cloudflare API; the account name is shown)
     BETTER_AUTH_SECRET     new, openssl rand -base64 $auth_secret_bytes (signs every user out)
     DIAGNOSTIC_TOKEN       new, openssl rand -hex $diagnostic_token_bytes
     GOOGLE_CLIENT_SECRET   prompt: Google Cloud > PartyRound > Clients > PartyRound web
     GOOGLE_AI_API_KEY      prompt: Google AI Studio > API keys
     ANTHROPIC_API_KEY      prompt, optional (Enter leaves it out)
3. "$dev_vault" / "$local_item" (skipped if it exists):
     BETTER_AUTH_SECRET     new, openssl rand -base64 $auth_secret_bytes
     GOOGLE_AI_API_KEY      prompt (Enter: the production key, which agents can then read)
4. "$dev_vault" / "$testflight_item" (skipped if it exists):
     ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_CONTENT  copied from $asc_source_vault/$asc_source_item
5. Agent "$agent_name": viewer on "$dev_vault" (never "$release_vault"). AGENT_NAME=... overrides.
6. scripts/ci-token.sh: the CI token, as below.
EOF
  "$root/scripts/ci-token.sh" --dry-run | sed 's/^/   /'
}

require_tools() {
  local tool
  for tool in pp gh jq openssl curl; do
    command -v "$tool" >/dev/null || { echo "$tool is not installed" >&2; exit 1; }
  done
  gh auth status >/dev/null 2>&1 || { echo "gh is not logged in: run gh auth login" >&2; exit 1; }
}

# --- Vaults ---------------------------------------------------------------------------------

ensure_vaults() {
  local names vault
  step "Vaults"
  names=$(admin vault list --output json | jq -r '.. | objects | select(has("name")) | .name')
  for vault in "$dev_vault" "$release_vault"; do
    if grep -qxF "$vault" <<<"$names"; then
      note "exists: $vault"
    else
      admin vault create --name "$vault" >/dev/null
      note "created: $vault"
    fi
  done
}

item_titles() {
  admin item list "$1" --output json | jq -r '.. | objects | select(has("title")) | .title'
}

# --- Reading and asking for values ----------------------------------------------------------

# Prints a field of an existing item into the caller's command substitution only.
read_field() {
  local vault=$1 item=$2 field=$3
  admin item view --vault-name "$vault" --item-title "$item" --field "$field"
}

# Asks until a value is typed; an optional value may be left empty.
ask_secret() {
  local prompt=$1 optional=${2:-required} value=""
  while true; do
    read -r -s -p "   $prompt: " value </dev/tty
    echo >/dev/tty
    if [ -n "$value" ] || [ "$optional" = optional ]; then
      break
    fi
    echo "   A value is required." >/dev/tty
  done
  printf '%s' "$value"
}

# Shows the account the token reaches, by name, so a token for another account is caught here.
check_cloudflare() {
  local token=$1 account_id=$2 name
  name=$(printf 'Authorization: Bearer %s\n' "$token" \
    | curl -fsS -H @- "https://api.cloudflare.com/client/v4/accounts/$account_id" \
    | jq -r '.result.name // empty') || true
  if [ -z "$name" ]; then
    echo "   The copied Cloudflare token cannot read the copied account (or lacks the" \
      "Account Settings Read permission this check needs)." >&2
    return 1
  fi
  note "Cloudflare token reaches account \"$name\""
  read -r -p "   Is that PartyRound's account? [y/N] " answer </dev/tty
  [ "$answer" = y ] || [ "$answer" = Y ]
}

# --- Creating items -------------------------------------------------------------------------

# Creates a custom item whose hidden fields are the named variables of the caller's environment;
# an empty one is left out. jq reads the values from its environment, so none reaches an argument
# list, and the item goes to pp admin on stdin.
create_item() {
  local vault=$1 title=$2
  shift 2
  jq -n --arg title "$title" --arg section "$section" '
    {
      title: $title,
      note: "PartyRound secrets; the references are listed in docs/secrets.md.",
      sections: [{
        section_name: $section,
        fields: [
          $ARGS.positional[]
          | select((env[.] // "") != "")
          | {field_name: ., field_type: "hidden", value: env[.]}
        ]
      }],
      extra_fields: []
    }' --args "$@" \
    | admin item create custom --vault-name "$vault" --from-template - >/dev/null
  note "created: $vault / $title"
}

# Each creator runs in a subshell, so the exported values end with it.
create_deploy_item() (
  CLOUDFLARE_API_TOKEN=$(read_field "$cloudflare_source_vault" "$cloudflare_source_item" API_TOKEN)
  CLOUDFLARE_ACCOUNT_ID=$(read_field "$cloudflare_source_vault" "$cloudflare_source_item" \
    ACCOUNT_ID)
  note "copied CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID"
  if ! check_cloudflare "$CLOUDFLARE_API_TOKEN" "$CLOUDFLARE_ACCOUNT_ID"; then
    note "Type PartyRound's own values instead."
    CLOUDFLARE_API_TOKEN=$(ask_secret "CLOUDFLARE_API_TOKEN (dashboard > My Profile > API Tokens)")
    CLOUDFLARE_ACCOUNT_ID=$(ask_secret "CLOUDFLARE_ACCOUNT_ID (the account's home page)")
  fi
  note "Google Cloud > project PartyRound (partyround-519114) > Google Auth Platform > Clients"
  note "> PartyRound web > Add secret. Keep the old secret until the new deploy works."
  GOOGLE_CLIENT_SECRET=$(ask_secret "GOOGLE_CLIENT_SECRET")
  GOOGLE_AI_API_KEY=$(ask_secret "GOOGLE_AI_API_KEY for production (Google AI Studio > API keys)")
  ANTHROPIC_API_KEY=$(ask_secret "ANTHROPIC_API_KEY for production (Enter: none)" optional)
  BETTER_AUTH_SECRET=$(openssl rand -base64 "$auth_secret_bytes")
  DIAGNOSTIC_TOKEN=$(openssl rand -hex "$diagnostic_token_bytes")
  note "generated BETTER_AUTH_SECRET and DIAGNOSTIC_TOKEN"
  export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID BETTER_AUTH_SECRET DIAGNOSTIC_TOKEN \
    GOOGLE_CLIENT_SECRET GOOGLE_AI_API_KEY ANTHROPIC_API_KEY
  create_item "$release_vault" "$deploy_item" CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID \
    BETTER_AUTH_SECRET DIAGNOSTIC_TOKEN GOOGLE_CLIENT_SECRET GOOGLE_AI_API_KEY ANTHROPIC_API_KEY
)

create_local_item() (
  GOOGLE_AI_API_KEY=$(ask_secret "GOOGLE_AI_API_KEY for local development (Enter: production's)" \
    optional)
  if [ -z "$GOOGLE_AI_API_KEY" ]; then
    GOOGLE_AI_API_KEY=$(read_field "$release_vault" "$deploy_item" GOOGLE_AI_API_KEY)
    note "using the production Google AI key; agents can read it in \"$dev_vault\""
  fi
  BETTER_AUTH_SECRET=$(openssl rand -base64 "$auth_secret_bytes")
  note "generated BETTER_AUTH_SECRET"
  export BETTER_AUTH_SECRET GOOGLE_AI_API_KEY
  create_item "$dev_vault" "$local_item" BETTER_AUTH_SECRET GOOGLE_AI_API_KEY
)

create_testflight_item() (
  ASC_KEY_ID=$(read_field "$asc_source_vault" "$asc_source_item" ASC_KEY_ID)
  ASC_ISSUER_ID=$(read_field "$asc_source_vault" "$asc_source_item" ASC_ISSUER_ID)
  ASC_KEY_CONTENT=$(read_field "$asc_source_vault" "$asc_source_item" ASC_KEY_CONTENT)
  note "copied from $asc_source_vault / $asc_source_item"
  export ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_CONTENT
  create_item "$dev_vault" "$testflight_item" ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_CONTENT
)

ensure_item() {
  local vault=$1 title=$2 titles=$3 create=$4
  step "$vault / $title"
  if grep -qxF "$title" <<<"$titles"; then
    note "exists, skipped (add a missing field in the Proton Pass app)"
    return
  fi
  "$create"
}

grant_agent() {
  step "Agent \"$agent_name\": viewer on $dev_vault"
  if admin agent access grant "$agent_name" --vault-name "$dev_vault" --role viewer \
    >/dev/null 2>&1; then
    note "granted"
  else
    note "not granted (already, or no agent named \"$agent_name\": see pp admin agent list)"
  fi
}

main() {
  if [ "$dry_run" = 1 ]; then
    print_plan
    return
  fi
  require_tools
  ensure_vaults
  local release_titles dev_titles
  release_titles=$(item_titles "$release_vault")
  dev_titles=$(item_titles "$dev_vault")
  ensure_item "$release_vault" "$deploy_item" "$release_titles" create_deploy_item
  ensure_item "$dev_vault" "$local_item" "$dev_titles" create_local_item
  ensure_item "$dev_vault" "$testflight_item" "$dev_titles" create_testflight_item
  grant_agent
  step "CI token for the production environment"
  "$root/scripts/ci-token.sh"
  step "Done"
  note "Ask the agent to run pnpm secrets:check, then to merge the pull request."
}

main
