#!/usr/bin/env bash
# Run by action.yml. The token and the values never reach an argument list or the log: values go
# from pass-cli into $GITHUB_ENV, each line masked first. The session lives in this run's temp
# directory and is logged out before the step ends, so later steps get the values, not the vault.
set -euo pipefail

if [ -z "${PROTON_PASS_PERSONAL_ACCESS_TOKEN:-}" ]; then
  echo "::error::PROTON_PASS_PERSONAL_ACCESS_TOKEN is not set in this GitHub environment (docs/secrets.md)."
  exit 1
fi

install_pass_cli() {
  local platform sha
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64)
      platform=linux-x86_64
      sha=$PASS_CLI_SHA256_LINUX_X86_64
      ;;
    Darwin-arm64)
      platform=macos-aarch64
      sha=$PASS_CLI_SHA256_MACOS_AARCH64
      ;;
    *)
      echo "::error::No pinned pass-cli for $(uname -s) $(uname -m)."
      exit 1
      ;;
  esac
  pass_cli="$RUNNER_TEMP/pass-cli"
  curl -fsSL -o "$pass_cli" \
    "https://proton.me/download/pass-cli/$PASS_CLI_VERSION/pass-cli-$platform"
  if ! echo "$sha  $pass_cli" | shasum -a 256 -c - >/dev/null; then
    echo "::error::pass-cli $PASS_CLI_VERSION does not match its pinned checksum."
    exit 1
  fi
  chmod +x "$pass_cli"
}

# The session key stays in this process's environment (key provider `env`), not on disk.
log_in() {
  export PROTON_PASS_SESSION_DIR="$RUNNER_TEMP/proton-pass-session"
  export PROTON_PASS_KEY_PROVIDER=env
  PROTON_PASS_ENCRYPTION_KEY="$(openssl rand -hex 32)"
  export PROTON_PASS_ENCRYPTION_KEY
  echo "::add-mask::$PROTON_PASS_ENCRYPTION_KEY"
  "$pass_cli" login >/dev/null
  trap log_out EXIT
}

log_out() {
  "$pass_cli" logout >/dev/null 2>&1 || "$pass_cli" logout --force >/dev/null 2>&1 || true
  rm -rf "$PROTON_PASS_SESSION_DIR"
}

# Every line of a value is masked on its own: GitHub matches masks line by line, and a key file
# spans several.
export_value() {
  local name=$1 value=$2 line delimiter
  while IFS= read -r line; do
    if [ -n "$line" ]; then echo "::add-mask::$line"; fi
  done <<<"$value"
  delimiter="EOF_$(openssl rand -hex 16)"
  {
    echo "$name<<$delimiter"
    printf '%s\n' "$value"
    echo "$delimiter"
  } >>"$GITHUB_ENV"
}

# A plain value is committed in the env file, so it is public and goes out unmasked.
export_plain_value() {
  local name=$1 value=$2
  echo "$name=$value" >>"$GITHUB_ENV"
  echo "$name set from the env file"
}

is_optional() {
  grep -qxF "$1" <<<"$OPTIONAL_NAMES"
}

load_reference() {
  local name=$1 reference=$2 value reason
  if value=$("$pass_cli" item view "$reference" 2>"$error_file"); then
    export_value "$name" "$value"
    echo "$name loaded"
    return
  fi
  # pass-cli's reason names the vault or item it couldn't find, never a value.
  reason=$(head -n 1 "$error_file" | cut -c1-200)
  if is_optional "$name"; then
    echo "$name not found in Proton Pass; optional, left unset ($reason)"
  else
    echo "::error::$name not found in Proton Pass ($reason)"
    missing+=("$name")
  fi
}

load_env_file() {
  local env_file=$1 name value
  while IFS='=' read -r name value; do
    case "$value" in
      pass://*) load_reference "$name" "$value" ;;
      *) export_plain_value "$name" "$value" ;;
    esac
  done < <(grep -E '^[A-Za-z_][A-Za-z0-9_]*=' "$env_file")
}

load_env_files() {
  local env_file
  while IFS= read -r env_file; do
    if [ -n "$env_file" ]; then
      load_env_file "$env_file"
    fi
  done <<<"$ENV_FILES"
}

# Each vault/item the env files reference, as "vault<TAB>item".
referenced_items() {
  local env_file
  while IFS= read -r env_file; do
    if [ -n "$env_file" ]; then
      grep -E '^[A-Za-z_][A-Za-z0-9_]*=pass://' "$env_file" | cut -d= -f2- \
        | sed -E 's|^pass://([^/]+)/([^/]+)/.*$|\1\t\2|'
    fi
  done <<<"$ENV_FILES" | sort -u
}

# A field name that appears twice in an item (an `item update` that added instead of replaced)
# makes a reference ambiguous, so the job stops before anything is exported. jq reads the item's
# JSON from the pipe and prints field names only.
check_duplicate_fields() {
  local vault item duplicates found=0
  while IFS=$'\t' read -r vault item; do
    duplicates=$("$pass_cli" item view --vault-name "$vault" --item-title "$item" --output json \
      | jq -r '[.. | objects | (.extra_fields?, .section_fields?) | arrays | .[] | .name]
        | group_by(.) | map(select(length > 1) | "\(.[0]) x\(length)") | .[]')
    if [ -n "$duplicates" ]; then
      echo "::error::$vault / $item has duplicated fields: $(tr '\n' ' ' <<<"$duplicates")"
      found=1
    fi
  done < <(referenced_items)
  if [ "$found" = 1 ]; then
    exit 1
  fi
}

error_file="$RUNNER_TEMP/pass-cli-error"
missing=()
install_pass_cli
log_in
check_duplicate_fields
load_env_files
if [ "${#missing[@]}" -gt 0 ]; then
  echo "::error::Not resolved: ${missing[*]}. The vault items are listed in docs/secrets.md."
  exit 1
fi
