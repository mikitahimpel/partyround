#!/usr/bin/env bash
# Gives the `production` GitHub environment its one secret: a read-only Proton Pass personal access
# token for the vaults its env files name. A token with item grants only cannot resolve
# pass://<vault>/<item> references (it does not see the vault), so the token gets viewer access to
# each vault. The workflows resolve the references at run time (.github/actions/proton-pass-env).
#
# Run by the owner on the Mac, in a terminal tab (not with `!`), after `pp admin login` (the owner's
# own session; each step asks for Touch ID) and with `gh` logged in. The token goes through a pipe
# into `gh secret set` and is never printed or passed as an argument.
#
#   scripts/ci-token.sh [--dry-run]
#
# A first run creates the token; a later run renews it (the old one stops working at once) and
# grants any vault added to the env files since. Run it again before the token expires.
set -euo pipefail

repo=mikitahimpel/partyround
env_name=production
token_name=partyround-ci-production
root=$(cd "$(dirname "$0")/.." && pwd)
env_files=(
  "$root/platforms/cloudflare/deploy/.env.deploy.pass"
  "$root/platforms/cloudflare/deploy/.env.production.pass"
)
# The longest expiry pass-cli offers.
expiration=1y

dry_run=0
case "${1:-}" in
  "") ;;
  --dry-run) dry_run=1 ;;
  *)
    echo "usage: $0 [--dry-run]" >&2
    exit 2
    ;;
esac

# Each distinct vault the env files reference.
vaults=$(grep -hE '^[A-Za-z_][A-Za-z0-9_]*=pass://' "${env_files[@]}" \
  | cut -d= -f2- | awk -F/ '{ print $3 }' | sort -u)

if [ "$dry_run" = 1 ]; then
  echo "Token '$token_name' for the GitHub environment '$env_name' of $repo, read-only on:"
  printf '%s\n' "$vaults" | awk '{ print "  vault " $0 }'
  exit 0
fi

# By full path: pp-admin is root's, in the system profile; ~/.local/bin is not.
pp_admin=/run/current-system/sw/bin/pp-admin
[ -x "$pp_admin" ] || { echo "pp admin is not set up on this Mac (pp.admin.enable)" >&2; exit 1; }
admin_pass() { "$pp_admin" "$@"; }
command -v gh >/dev/null || { echo "gh is not installed" >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "gh is not logged in: run gh auth login" >&2; exit 1; }

# The token reads every production secret, and this repository is public: only main may run a job
# in the environment, so a workflow edited on another branch cannot reach it.
restrict_to_main() {
  gh api -X PUT "repos/$repo/environments/$env_name" --input - >/dev/null <<JSON
{"deployment_branch_policy": {"protected_branches": false, "custom_branch_policies": true}}
JSON
  if ! gh api "repos/$repo/environments/$env_name/deployment-branch-policies" \
    --jq '.branch_policies[].name' | grep -qx main; then
    gh api -X POST "repos/$repo/environments/$env_name/deployment-branch-policies" \
      -f name=main -f type=branch >/dev/null
  fi
  echo "$env_name: runs come only from main"
}

# Prints the token's create or renew output, which holds the token, only into the pipe.
issue_token() {
  if admin_pass personal-access-token list | grep -qw -- "$token_name"; then
    admin_pass personal-access-token renew --personal-access-token-name "$token_name" \
      --expiration "$expiration"
  else
    admin_pass personal-access-token create --name "$token_name" --expiration "$expiration"
  fi
}

store_token() {
  local token
  token=$(grep -oE 'pst_[^[:space:]"]+' | head -n 1)
  if [ -z "$token" ]; then
    echo "pass-cli printed no token for $token_name" >&2
    exit 1
  fi
  printf '%s' "$token" | gh secret set PROTON_PASS_PERSONAL_ACCESS_TOKEN --env "$env_name" \
    --repo "$repo"
}

# A grant the token already has fails; the listing at the end shows what it can read.
grant_vaults() {
  local vault
  while IFS= read -r vault; do
    if admin_pass personal-access-token access grant --personal-access-token-name "$token_name" \
      --vault-name "$vault" --role viewer >/dev/null 2>&1; then
      echo "granted vault $vault"
    else
      echo "not granted (already, or the vault is missing): $vault"
    fi
  done <<<"$vaults"
}

restrict_to_main
issue_token | store_token
echo "set PROTON_PASS_PERSONAL_ACCESS_TOKEN in '$env_name' ($token_name, expires in $expiration)"
grant_vaults
echo
echo "What $token_name can read:"
admin_pass personal-access-token access list-access --personal-access-token-name "$token_name"
