#!/usr/bin/env bash
# Sets up PartyRound's Proton Pass vaults, items and tokens in one run (docs/secrets.md).
#
# Run by the owner on the Mac, in a terminal tab (not with `!`), after `pp admin login`, with `gh`
# logged in:
#
#   scripts/proton-setup.sh --dry-run   read-only checks and the plan; no pp admin call
#   scripts/proton-setup.sh             do it; a rerun fills only what is still missing
#
# 1. scripts/proton-setup-worker.sh runs as _ppadmin inside `pp admin run` (one Touch ID): the
#    vaults, the items, the local auth secret, the App Store Connect key, the agent's access.
# 2. The only value that exists nowhere: the production Anthropic key. The Console opens and a
#    hidden prompt takes the paste; Enter skips it (a rerun asks again).
# 3. scripts/ci-token.sh: the CI token "PartyRound CI" into the `production` environment.
# 4. The one-day token "PartyRound migration" (editor) as PROTON_MIGRATION_TOKEN, for the
#    migrate-secrets workflow, which copies the existing GitHub secrets into the vault.
# No value is printed or passed as an argument outside the worker.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)

readonly AGENT_NAME=${AGENT_NAME:-Mac}
readonly REPO="mikitahimpel/partyround"
readonly ENVIRONMENT="production"
readonly RELEASE_VAULT="PartyRound Release"
readonly ANTHROPIC_KEYS_URL="https://console.anthropic.com/settings/keys"
readonly MIGRATION_TOKEN_NAME="PartyRound migration"
readonly MIGRATION_SECRET="PROTON_MIGRATION_TOKEN"
# The migration runs once, right after this script.
readonly MIGRATION_EXPIRATION=1d
# `pp admin` itself, by full path: ~/.local/bin, where `pp` lives, is writable by agents.
readonly PP_ADMIN=/run/current-system/sw/bin/pp-admin
# The GitHub secrets the migrate-secrets workflow copies.
readonly MIGRATED_SECRETS="CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID BETTER_AUTH_SECRET
  DIAGNOSTIC_TOKEN GOOGLE_AI_API_KEY GOOGLE_CLIENT_SECRET BETTER_AUTH_URL GOOGLE_CLIENT_ID"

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

check_tools() {
  local tool
  for tool in pp gh jq open; do
    command -v "$tool" >/dev/null || fail "$tool is not installed"
  done
  gh auth status >/dev/null 2>&1 || fail "gh is not logged in: run gh auth login"
  [[ -x "$PP_ADMIN" ]] || fail "pp admin is not set up on this Mac (pp.admin.enable)"
  note "pp, gh (logged in), jq, open, pp admin"
}

# The pass-cli that holds the admin session; pp-admin names it only in its session script.
admin_pass_cli() {
  local session_script
  session_script=$(sed -n 's/^SESSION_SCRIPT="\(.*\)"$/\1/p' "$PP_ADMIN")
  sed -n 's/^PASS_CLI="\(.*\)"$/\1/p' "$session_script"
}

# _ppadmin cannot enter the repository, so the worker and its env file (settings only) are
# copied to a world-readable temporary folder.
stage_worker() {
  work_dir=$(mktemp -d /tmp/partyround-setup.XXXXXX)
  trap 'rm -rf "$work_dir"' EXIT
  chmod 755 "$work_dir"
  cp "$root/scripts/proton-setup-worker.sh" "$work_dir/worker.sh"
  chmod 755 "$work_dir/worker.sh"
  printf 'AGENT_NAME=%s\n' "$AGENT_NAME" >"$work_dir/worker.env"
  chmod 644 "$work_dir/worker.env"
  pass_cli=$(admin_pass_cli)
  [[ -n "$pass_cli" ]] || fail "cannot find the pass-cli of pp admin's session script"
}

run_worker() {
  "$PP_ADMIN" run --env-file "$work_dir/worker.env" -- "$work_dir/worker.sh" "$pass_cli" "$1"
}

prepare() {
  step "Vaults and items (pp admin, one Touch ID)"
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

# Enter leaves the key out; text then comes from Gemini until a rerun stores it.
ask_anthropic() {
  local value=""
  open "$ANTHROPIC_KEYS_URL"
  note "Create Key, name partyround-production, copy it (Enter skips)" >/dev/tty
  read -r -s -p "   Paste it here (hidden): " value </dev/tty
  echo >/dev/tty
  printf '%s' "$value"
}

collect() {
  local vault item field
  entries='[]'
  step "Anthropic key"
  if [[ ! -s "$asks" ]]; then
    note "already stored"
    return
  fi
  while IFS=$'\t' read -r -u 3 vault item field; do
    entries=$(VALUE=$(ask_anthropic) jq -c --arg vault "$vault" --arg item "$item" \
      --arg field "$field" \
      'if env.VALUE == "" then . else . + [{vault: $vault, item: $item, field: $field,
        value: env.VALUE}] end' <<<"$entries")
    if [[ "$entries" == '[]' ]]; then
      note "skipped; run this script again to add it"
    fi
  done 3<"$asks"
}

store() {
  step "Store and list (pp admin, one Touch ID)"
  run_worker store <<<"$entries" | sed 's/^/   /'
  unset entries
  note "\"migrate\" fields are written by the migrate-secrets workflow"
}

# Prints the token's create or renew output only into the pipe; gh reads it on stdin.
issue_migration_token() {
  step "Migration token \"$MIGRATION_TOKEN_NAME\" ($MIGRATION_EXPIRATION, editor)"
  {
    if "$PP_ADMIN" personal-access-token list | grep -qF -- "$MIGRATION_TOKEN_NAME"; then
      "$PP_ADMIN" personal-access-token renew \
        --personal-access-token-name "$MIGRATION_TOKEN_NAME" --expiration "$MIGRATION_EXPIRATION"
    else
      "$PP_ADMIN" personal-access-token create --name "$MIGRATION_TOKEN_NAME" \
        --expiration "$MIGRATION_EXPIRATION"
    fi
  } | grep -oE 'pst_[^[:space:]"]+' | head -n 1 | tr -d '\n' \
    | gh secret set "$MIGRATION_SECRET" --env "$ENVIRONMENT" --repo "$REPO"
  if "$PP_ADMIN" personal-access-token access grant \
    --personal-access-token-name "$MIGRATION_TOKEN_NAME" --vault-name "$RELEASE_VAULT" \
    --role editor >/dev/null 2>&1; then
    note "granted editor on $RELEASE_VAULT"
  else
    note "editor on $RELEASE_VAULT already granted"
  fi
  note "set $MIGRATION_SECRET in the $ENVIRONMENT environment"
}

dry_run() {
  local names name
  step "Tools"
  check_tools
  pass_cli=$(admin_pass_cli)
  note "pp admin's pass-cli: ${pass_cli:-NOT FOUND}"
  step "GitHub secrets the migrate-secrets workflow copies (names only)"
  names=$( (gh secret list --repo "$REPO" --json name --jq '.[].name'
    gh secret list --repo "$REPO" --env "$ENVIRONMENT" --json name --jq '.[].name') | sort -u)
  for name in $MIGRATED_SECRETS; do
    if grep -qx "$name" <<<"$names"; then
      note "present  $name"
    else
      note "absent   $name"
    fi
  done
  step "Plan"
  cat <<EOF
   pp admin #1  vaults PartyRound, PartyRound Release; items Deploy Production, Local Development,
                TestFlight (missing only); Local Development BETTER_AUTH_SECRET generated (local
                only); TestFlight ASC_* copied from Memoxia / TestFlight; agent $AGENT_NAME viewer
                on PartyRound
   prompt       production ANTHROPIC_API_KEY: opens $ANTHROPIC_KEYS_URL, hidden paste,
                Enter skips
   pp admin #2  store it; list every field (migrated ones show "migrate" until the workflow runs)
   ci-token.sh  "PartyRound CI" (1y, viewer) as PROTON_PASS_PERSONAL_ACCESS_TOKEN in $ENVIRONMENT;
                $ENVIRONMENT limited to main
   token        "$MIGRATION_TOKEN_NAME" ($MIGRATION_EXPIRATION, editor on $RELEASE_VAULT) as
                $MIGRATION_SECRET in $ENVIRONMENT
EOF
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
  store
  step "CI token (scripts/ci-token.sh)"
  "$root/scripts/ci-token.sh"
  issue_migration_token
  step "Done"
  note "Next: gh workflow run migrate-secrets.yml --ref main (docs/secrets.md)"
}

main
