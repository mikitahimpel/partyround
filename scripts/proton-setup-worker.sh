#!/bin/bash
# The part of scripts/proton-setup.sh that runs as _ppadmin inside `pp admin run` (one Touch ID per
# run). macOS shows another user's process arguments to nobody but root, which is why values may
# go to pass-cli as arguments here and nowhere else. Nothing prints a value.
#
#   proton-setup-worker.sh <pass-cli> prepare
#       creates the vaults and items, fills what needs no GitHub secret (the local auth secret,
#       the App Store Connect key), grants the agent, and prints `ask<TAB>vault<TAB>item<TAB>FIELD`
#       for a field only the owner can supply (the production Anthropic key)
#   proton-setup-worker.sh <pass-cli> store
#       reads [{vault, item, field, value}] on stdin, sets those fields, then lists every field
#
# The production fields that exist as GitHub secrets are written by the migrate-secrets workflow.
set -euo pipefail
export PATH=/usr/bin:/bin

readonly DEV_VAULT="PartyRound"
readonly RELEASE_VAULT="PartyRound Release"
readonly DEPLOY_ITEM="Deploy Production"
readonly LOCAL_ITEM="Local Development"
readonly TESTFLIGHT_ITEM="TestFlight"
readonly ASC_SOURCE_VAULT="Memoxia"
readonly ASC_SOURCE_ITEM="TestFlight"
readonly SECTION="Secrets"

# better-auth needs at least 32 characters; 32 random bytes in base64 are 44.
readonly AUTH_SECRET_BYTES=32

readonly MIGRATED_FIELDS="CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID BETTER_AUTH_SECRET
  DIAGNOSTIC_TOKEN GOOGLE_CLIENT_SECRET GOOGLE_AI_API_KEY"
readonly LOCAL_FIELDS="BETTER_AUTH_SECRET"
readonly TESTFLIGHT_FIELDS="ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_CONTENT"

pass_cli=$1
mode=$2

pass() { "$pass_cli" "$@"; }
say() { printf '%-9s %s\n' "$1" "$2"; }

field_present() {
  local value
  value=$(pass item view "pass://$1/$2/$3" 2>/dev/null) || return 1
  [[ -n "$value" ]]
}

# Every --field becomes a hidden custom field when the item does not have it yet.
set_field() {
  pass item update --vault-name "$1" --item-title "$2" --field-type hidden \
    --field "$3=$4" >/dev/null
  say set "$1 / $2 / $3"
}

ensure_vault() {
  if pass vault list --output json | jq -e --arg name "$1" \
    '[.. | objects | .name? | strings] | index($name) != null' >/dev/null; then
    say exists "vault $1"
    return
  fi
  pass vault create --name "$1" >/dev/null
  say created "vault $1"
}

ensure_item() {
  if pass item view --vault-name "$1" --item-title "$2" >/dev/null 2>&1; then
    say exists "$1 / $2"
    return
  fi
  jq -n --arg title "$2" --arg section "$SECTION" '{
      title: $title,
      note: "PartyRound secrets; the references are listed in docs/secrets.md.",
      sections: [{section_name: $section, fields: []}],
      extra_fields: []
    }' | pass item create custom --vault-name "$1" --from-template - >/dev/null
  say created "$1 / $2"
}

fill_copied() {
  local field=$1 value
  if field_present "$DEV_VAULT" "$TESTFLIGHT_ITEM" "$field"; then
    return
  fi
  if value=$(pass item view "pass://$ASC_SOURCE_VAULT/$ASC_SOURCE_ITEM/$field" 2>/dev/null) \
    && [[ -n "$value" ]]; then
    set_field "$DEV_VAULT" "$TESTFLIGHT_ITEM" "$field" "$value"
  else
    say missing "$ASC_SOURCE_VAULT / $ASC_SOURCE_ITEM / $field (copy source)"
  fi
}

grant_agent() {
  if pass agent access grant "$AGENT_NAME" --vault-name "$DEV_VAULT" --role viewer \
    >/dev/null 2>&1; then
    say granted "agent $AGENT_NAME: viewer on $DEV_VAULT"
  else
    say kept "agent $AGENT_NAME on $DEV_VAULT (already granted, or no such agent)"
  fi
}

prepare() {
  ensure_vault "$DEV_VAULT"
  ensure_vault "$RELEASE_VAULT"
  ensure_item "$RELEASE_VAULT" "$DEPLOY_ITEM"
  ensure_item "$DEV_VAULT" "$LOCAL_ITEM"
  ensure_item "$DEV_VAULT" "$TESTFLIGHT_ITEM"
  if ! field_present "$DEV_VAULT" "$LOCAL_ITEM" BETTER_AUTH_SECRET; then
    set_field "$DEV_VAULT" "$LOCAL_ITEM" BETTER_AUTH_SECRET \
      "$(openssl rand -base64 "$AUTH_SECRET_BYTES")"
  fi
  local field
  for field in $TESTFLIGHT_FIELDS; do
    fill_copied "$field"
  done
  grant_agent
  if ! field_present "$RELEASE_VAULT" "$DEPLOY_ITEM" ANTHROPIC_API_KEY; then
    printf 'ask\t%s\t%s\t%s\n' "$RELEASE_VAULT" "$DEPLOY_ITEM" ANTHROPIC_API_KEY
  fi
}

list_item() {
  local vault=$1 item=$2 fields=$3 missing_label=$4 field
  for field in $fields; do
    if field_present "$vault" "$item" "$field"; then
      say ok "$vault / $item / $field"
    else
      say "$missing_label" "$vault / $item / $field"
    fi
  done
}

store() {
  local entries count index vault item field value
  entries=$(cat)
  count=$(jq length <<<"$entries")
  for ((index = 0; index < count; index++)); do
    vault=$(jq -r ".[$index].vault" <<<"$entries")
    item=$(jq -r ".[$index].item" <<<"$entries")
    field=$(jq -r ".[$index].field" <<<"$entries")
    value=$(jq -r ".[$index].value" <<<"$entries")
    if [[ -n "$value" ]]; then
      set_field "$vault" "$item" "$field" "$value"
    fi
  done
  echo
  list_item "$RELEASE_VAULT" "$DEPLOY_ITEM" "$MIGRATED_FIELDS" migrate
  list_item "$RELEASE_VAULT" "$DEPLOY_ITEM" ANTHROPIC_API_KEY skipped
  list_item "$DEV_VAULT" "$LOCAL_ITEM" "$LOCAL_FIELDS" MISSING
  list_item "$DEV_VAULT" "$TESTFLIGHT_ITEM" "$TESTFLIGHT_FIELDS" MISSING
}

case "$mode" in
  prepare) prepare ;;
  store) store ;;
  *)
    echo "usage: proton-setup-worker.sh <pass-cli> prepare|store" >&2
    exit 2
    ;;
esac
