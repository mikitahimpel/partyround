#!/bin/bash
# The part of scripts/proton-setup.sh that runs as _ppadmin inside `pp admin run` (one Touch ID per
# run). macOS shows another user's process arguments to nobody but root, which is why values may
# go to pass-cli and curl as arguments here and nowhere else. Nothing prints a value.
#
#   proton-setup-worker.sh <pass-cli> prepare
#       creates the vaults and items, fills every field it can (copied, generated, or a new
#       Cloudflare token), grants the agent, and prints one `ask<TAB>vault<TAB>item<TAB>FIELD`
#       line per field only the owner can supply
#   proton-setup-worker.sh <pass-cli> store
#       reads [{vault, item, field, value}] on stdin, sets those fields, then checks every field
#
# The env file proton-setup.sh runs it with carries AGENT_NAME and CLOUDFLARE_* settings below.
set -euo pipefail
export PATH=/usr/bin:/bin

readonly DEV_VAULT="PartyRound"
readonly RELEASE_VAULT="PartyRound Release"
readonly DEPLOY_ITEM="Deploy Production"
readonly LOCAL_ITEM="Local Development"
readonly TESTFLIGHT_ITEM="TestFlight"
readonly ADMIN_VAULT="Admin"
readonly AGENTS_VAULT="Agents"
readonly AGENTS_CLOUDFLARE_ITEM="Cloudflare"
readonly ASC_SOURCE_VAULT="Memoxia"
readonly ASC_SOURCE_ITEM="TestFlight"
readonly SECTION="Secrets"

# better-auth needs at least 32 characters; 32 random bytes in base64 are 44.
readonly AUTH_SECRET_BYTES=32
readonly DIAGNOSTIC_TOKEN_BYTES=32

# The deploy token: exactly what `alchemy deploy` and the Image sweep call. Account: Workers
# scripts, Durable Objects and static assets; the R2 bucket and its objects; D1 and its
# migrations; the Secrets Store behind Alchemy's state store; the Workers observability settings;
# the account itself. Zone partyround.day: the zone lookup and the Workers custom domain.
readonly ACCOUNT_PERMISSIONS='["Workers Scripts Write","Workers R2 Storage Write","D1 Write",
  "Secrets Store Write","Workers Observability Write","Account Settings Read"]'
readonly ZONE_PERMISSIONS='["Zone Read","Workers Routes Write"]'
readonly TOKEN_NAME="partyround-deploy-production"
readonly CLOUDFLARE_TITLE_PATTERN="cloudflare"
readonly CLOUDFLARE_TOKEN_PATTERN='^[A-Za-z0-9_-]{40,100}$'
readonly CLOUDFLARE_API="https://api.cloudflare.com/client/v4"

pass_cli=$1
mode=$2

pass() { "$pass_cli" "$@"; }
say() { printf '%-9s %s\n' "$1" "$2"; }

# --- Proton Pass --------------------------------------------------------------------------------

field_present() {
  local value
  value=$(pass item view "pass://$1/$2/$3" 2>/dev/null) || return 1
  [[ -n "$value" ]]
}

read_field() {
  pass item view "pass://$1/$2/$3" 2>/dev/null
}

# Every --field becomes a hidden custom field when the item does not have it yet.
set_field() {
  local vault=$1 item=$2 field=$3 value=$4
  pass item update --vault-name "$vault" --item-title "$item" --field-type hidden \
    --field "$field=$value" >/dev/null
  say set "$vault / $item / $field"
}

ensure_vault() {
  local vault=$1
  if pass vault list --output json | jq -e --arg name "$vault" \
    '[.. | objects | .name? | strings] | index($name) != null' >/dev/null; then
    say exists "vault $vault"
    return
  fi
  pass vault create --name "$vault" >/dev/null
  say created "vault $vault"
}

ensure_item() {
  local vault=$1 item=$2
  if pass item view --vault-name "$vault" --item-title "$item" >/dev/null 2>&1; then
    say exists "$vault / $item"
    return
  fi
  jq -n --arg title "$item" --arg section "$SECTION" '{
      title: $title,
      note: "PartyRound secrets; the references are listed in docs/secrets.md.",
      sections: [{section_name: $section, fields: []}],
      extra_fields: []
    }' | pass item create custom --vault-name "$vault" --from-template - >/dev/null
  say created "$vault / $item"
}

ask() {
  printf 'ask\t%s\t%s\t%s\n' "$1" "$2" "$3"
}

fill_generated() {
  local vault=$1 item=$2 field=$3 command=$4 bytes=$5
  if field_present "$vault" "$item" "$field"; then
    return
  fi
  set_field "$vault" "$item" "$field" "$(openssl rand "$command" "$bytes")"
}

fill_copied() {
  local vault=$1 item=$2 field=$3 source_vault=$4 source_item=$5 source_field=$6 value
  if field_present "$vault" "$item" "$field"; then
    return
  fi
  if value=$(read_field "$source_vault" "$source_item" "$source_field") && [[ -n "$value" ]]; then
    set_field "$vault" "$item" "$field" "$value"
    return
  fi
  say missing "$source_vault / $source_item / $source_field (copy source)"
  ask "$vault" "$item" "$field"
}

fill_asked() {
  if ! field_present "$1" "$2" "$3"; then
    ask "$1" "$2" "$3"
  fi
}

# --- Cloudflare ---------------------------------------------------------------------------------

cloudflare() {
  local method=$1 path=$2 token=$3
  local request=(curl -sS -X "$method" -H "Authorization: Bearer $token")
  if [[ "$method" == POST ]]; then
    request+=(-H "Content-Type: application/json" --data-binary @-)
  fi
  "${request[@]}" "$CLOUDFLARE_API/$path"
}

cloudflare_ok() {
  jq -e '.success == true' >/dev/null 2>&1
}

# A token in the Admin vault that may read permission groups can create tokens (memoxia's rule).
find_creator_token() {
  local candidates candidate
  candidates=$(pass item list --vault-name "$ADMIN_VAULT" --output json --show-secrets \
    2>/dev/null | jq -r --arg pattern "$CLOUDFLARE_TITLE_PATTERN" \
    --arg token "$CLOUDFLARE_TOKEN_PATTERN" '
      (if type == "array" then . else (.items // []) end)[]
      | select(([.. | objects | .title? | strings] | first // "") | test($pattern; "i"))
      | [.. | strings | select(test($token))] | unique[]') || true
  while IFS= read -r candidate; do
    [[ -n "$candidate" ]] || continue
    if cloudflare GET user/tokens/permission_groups "$candidate" | cloudflare_ok; then
      printf '%s' "$candidate"
      return
    fi
  done <<<"$candidates"
  return 1
}

# The account that runs partyround-api.
find_account() {
  local token=$1 id
  for id in $(cloudflare GET "accounts?per_page=50" "$token" | jq -r '.result[]?.id'); do
    if cloudflare GET "accounts/$id/workers/scripts" "$token" \
      | jq -e '[.result[]?.id] | index("partyround-api") != null' >/dev/null; then
      printf '%s' "$id"
      return
    fi
  done
  return 1
}

find_zone() {
  local token=$1 account=$2
  cloudflare GET "zones?name=$CLOUDFLARE_ZONE&account.id=$account" "$token" \
    | jq -r '.result[0].id // empty'
}

# Removes tokens of this name left by an earlier run that stopped before storing its token.
delete_stale_tokens() {
  local creator=$1 id
  for id in $(cloudflare GET "user/tokens?per_page=50" "$creator" \
    | jq -r --arg name "$TOKEN_NAME" '.result[]? | select(.name == $name) | .id'); do
    cloudflare DELETE "user/tokens/$id" "$creator" >/dev/null
    say deleted "Cloudflare token $TOKEN_NAME ($id), never stored"
  done
}

token_request() {
  local groups=$1 account=$2 zone=$3
  jq -c -n --argjson groups "$groups" --argjson account_names "$ACCOUNT_PERMISSIONS" \
    --argjson zone_names "$ZONE_PERMISSIONS" --arg name "$TOKEN_NAME" \
    --arg account "com.cloudflare.api.account.$account" \
    --arg zone "com.cloudflare.api.account.zone.$zone" '
    def ids($names): [$names[] as $n | $groups.result[] | select(.name == $n) | {id}];
    {
      name: $name,
      policies: [
        {effect: "allow", resources: {($account): "*"}, permission_groups: ids($account_names)},
        {effect: "allow", resources: {($zone): "*"}, permission_groups: ids($zone_names)}
      ]
    }'
}

check_groups() {
  local groups=$1 missing
  missing=$(jq -r --argjson names "$ACCOUNT_PERMISSIONS" --argjson zone "$ZONE_PERMISSIONS" \
    '[$names[], $zone[]] - [.result[].name] | join(", ")' <<<"$groups")
  if [[ -n "$missing" ]]; then
    say missing "Cloudflare permission groups: $missing"
    return 1
  fi
}

create_cloudflare_token() {
  local creator account zone groups request created token token_id
  if ! creator=$(find_creator_token); then
    say missing "a token-creating Cloudflare token in $ADMIN_VAULT (title contains cloudflare)"
    return 1
  fi
  say found "token creator in $ADMIN_VAULT"
  if ! account=$(find_account "$creator"); then
    say missing "the Cloudflare account that runs partyround-api"
    return 1
  fi
  zone=$(find_zone "$creator" "$account")
  if [[ -z "$zone" ]]; then
    say missing "zone $CLOUDFLARE_ZONE"
    return 1
  fi
  if ! field_present "$RELEASE_VAULT" "$DEPLOY_ITEM" CLOUDFLARE_ACCOUNT_ID; then
    set_field "$RELEASE_VAULT" "$DEPLOY_ITEM" CLOUDFLARE_ACCOUNT_ID "$account"
  fi
  groups=$(cloudflare GET user/tokens/permission_groups "$creator")
  check_groups "$groups" || return 1
  delete_stale_tokens "$creator"
  request=$(token_request "$groups" "$account" "$zone")
  created=$(cloudflare POST user/tokens "$creator" <<<"$request")
  if ! cloudflare_ok <<<"$created"; then
    say refused "Cloudflare: $(jq -c '[.errors[]?.message]' <<<"$created")"
    return 1
  fi
  token=$(jq -r .result.value <<<"$created")
  token_id=$(jq -r .result.id <<<"$created")
  if ! cloudflare GET user/tokens/verify "$token" | cloudflare_ok \
    || ! set_field "$RELEASE_VAULT" "$DEPLOY_ITEM" CLOUDFLARE_API_TOKEN "$token"; then
    cloudflare DELETE "user/tokens/$token_id" "$creator" >/dev/null || true
    say failed "verify or store the new Cloudflare token; deleted it again"
    return 1
  fi
  say created "Cloudflare token $TOKEN_NAME (account and $CLOUDFLARE_ZONE only)"
}

fill_cloudflare() {
  if field_present "$RELEASE_VAULT" "$DEPLOY_ITEM" CLOUDFLARE_API_TOKEN; then
    return
  fi
  if create_cloudflare_token; then
    return
  fi
  fill_copied "$RELEASE_VAULT" "$DEPLOY_ITEM" CLOUDFLARE_ACCOUNT_ID \
    "$AGENTS_VAULT" "$AGENTS_CLOUDFLARE_ITEM" ACCOUNT_ID
  ask "$RELEASE_VAULT" "$DEPLOY_ITEM" CLOUDFLARE_API_TOKEN
}

# --- Modes --------------------------------------------------------------------------------------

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

  fill_cloudflare
  fill_generated "$RELEASE_VAULT" "$DEPLOY_ITEM" BETTER_AUTH_SECRET -base64 "$AUTH_SECRET_BYTES"
  fill_generated "$RELEASE_VAULT" "$DEPLOY_ITEM" DIAGNOSTIC_TOKEN -hex "$DIAGNOSTIC_TOKEN_BYTES"
  fill_asked "$RELEASE_VAULT" "$DEPLOY_ITEM" GOOGLE_CLIENT_SECRET
  fill_asked "$RELEASE_VAULT" "$DEPLOY_ITEM" ANTHROPIC_API_KEY
  fill_asked "$RELEASE_VAULT" "$DEPLOY_ITEM" GOOGLE_AI_API_KEY

  fill_generated "$DEV_VAULT" "$LOCAL_ITEM" BETTER_AUTH_SECRET -base64 "$AUTH_SECRET_BYTES"
  fill_asked "$DEV_VAULT" "$LOCAL_ITEM" ANTHROPIC_API_KEY
  fill_asked "$DEV_VAULT" "$LOCAL_ITEM" GOOGLE_AI_API_KEY

  local field
  for field in ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_CONTENT; do
    fill_copied "$DEV_VAULT" "$TESTFLIGHT_ITEM" "$field" "$ASC_SOURCE_VAULT" "$ASC_SOURCE_ITEM" \
      "$field"
  done
  grant_agent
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
    if [[ -n "$value" ]] && ! field_present "$vault" "$item" "$field"; then
      set_field "$vault" "$item" "$field" "$value"
    fi
  done
  check_all
}

readonly DEPLOY_FIELDS="CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID BETTER_AUTH_SECRET
  DIAGNOSTIC_TOKEN GOOGLE_CLIENT_SECRET ANTHROPIC_API_KEY GOOGLE_AI_API_KEY"
readonly LOCAL_FIELDS="BETTER_AUTH_SECRET ANTHROPIC_API_KEY GOOGLE_AI_API_KEY"
readonly TESTFLIGHT_FIELDS="ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_CONTENT"

# Prints ok or MISSING per field; returns 1 when one is missing.
check_item() {
  local vault=$1 item=$2 fields=$3 field missing=0
  for field in $fields; do
    if field_present "$vault" "$item" "$field"; then
      say ok "$vault / $item / $field"
    else
      say MISSING "$vault / $item / $field"
      missing=1
    fi
  done
  return "$missing"
}

check_all() {
  local missing=0
  echo
  check_item "$RELEASE_VAULT" "$DEPLOY_ITEM" "$DEPLOY_FIELDS" || missing=1
  check_item "$DEV_VAULT" "$LOCAL_ITEM" "$LOCAL_FIELDS" || missing=1
  check_item "$DEV_VAULT" "$TESTFLIGHT_ITEM" "$TESTFLIGHT_FIELDS" || missing=1
  return "$missing"
}

case "$mode" in
  prepare) prepare ;;
  store) store ;;
  *)
    echo "usage: proton-setup-worker.sh <pass-cli> prepare|store" >&2
    exit 2
    ;;
esac
