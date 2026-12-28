#!/usr/bin/env bash
# Checks that every pass://PartyRound/... reference of every committed template resolves, with the
# agent session. It prints references and ok/MISSING, never a value. The "PartyRound Release"
# references are read only by the owner's admin session and the `production` GitHub environment;
# a deploy run reports each of them (docs/secrets.md).
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
dev_vault="PartyRound"
templates=(
  "$root/.env.pass"
  "$root/platforms/tvos/release/.env.testflight.pass"
)
export PROTON_PASS_AGENT_REASON="check PartyRound references"

dev_references() {
  grep -hoE '^[A-Z][A-Z0-9_]*=pass://.*' "${templates[@]}" | cut -d= -f2- \
    | grep -F "pass://$dev_vault/" | sort -u
}

missing=0
while IFS= read -r reference; do
  if pp item view "$reference" >/dev/null 2>&1; then
    echo "ok       $reference"
  else
    echo "MISSING  $reference"
    missing=1
  fi
done < <(dev_references)
exit "$missing"
