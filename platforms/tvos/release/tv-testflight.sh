#!/usr/bin/env bash
# Archives the Apple TV app from a clean checkout of HEAD and uploads it to TestFlight.
#
#   pnpm --filter tvos release [--build <n>]
#   pnpm --filter tvos release:unsigned [--build <n>]
#
# release runs this script through pp run, with the key references in
# platforms/tvos/release/.env.testflight.pass.
#
# --build sets CFBundleVersion (default: UTC YYMMDDHHMM). --unsigned archives without signing
# or uploading and needs no key: it checks that the project, bundle and asset catalog build.
# The App Store Connect API key comes only from the environment: ASC_KEY_ID, ASC_ISSUER_ID and
# ASC_KEY_CONTENT (the .p8, base64). Logs: ~/.local/state/partyround/testflight/<build>-<sha>/.
set -euo pipefail

readonly TEAM_ID="2666YPBJTB"
readonly SCHEME="PartyRound"
# The web Worker's workers.dev origin until the project has its own domain.
readonly PRODUCTION_WEB_URL="https://partyround.gimpelllll.workers.dev"
readonly PRODUCTION_API_URL="https://partyround.gimpelllll.workers.dev/api"
readonly KEPT_BUILDS=3

usage() {
  echo "usage: tv-testflight.sh [--build <n>] [--unsigned]" >&2
  exit 2
}

build=""
unsigned=0
while (($#)); do
  case "$1" in
    --build)
      build=${2:-}
      shift 2
      ;;
    --unsigned)
      unsigned=1
      shift
      ;;
    *) usage ;;
  esac
done

# YYMMDDHHMM in UTC: a later build always has a larger number, with no App Store Connect call.
next_build_number() {
  date -u +%y%m%d%H%M
}

require_build_number() {
  if [[ ! "$build" =~ ^[0-9]+$ ]]; then
    echo "--build takes a whole number, not \"$build\"." >&2
    exit 2
  fi
}

require_key_environment() {
  local name
  for name in ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_CONTENT; do
    if [[ -z "${!name:-}" ]]; then
      echo "$name is not set; run this through pnpm --filter tvos release." >&2
      exit 1
    fi
  done
}

warn_about_local_changes() {
  if [[ -n "$(git status --porcelain)" ]]; then
    echo "Uncommitted changes are not part of this build; it archives commit ${sha:0:9}."
  fi
}

acquire_lock() {
  if ! mkdir "$state_dir/lock" 2>/dev/null; then
    echo "Another TestFlight build holds $state_dir/lock; two Xcode archives never run at once." >&2
    exit 1
  fi
}

clean_up() {
  rm -f "$build_dir/AuthKey.p8"
  git -C "$repo" worktree remove --force "$build_dir/source" 2>/dev/null || true
  rmdir "$state_dir/lock" 2>/dev/null || true
}

stay_awake() {
  if command -v caffeinate >/dev/null; then
    caffeinate -dimsu -w "$$" &
  fi
}

write_authentication_key() {
  key_path="$build_dir/AuthKey.p8"
  (umask 077 && printf '%s' "$ASC_KEY_CONTENT" | openssl base64 -d -A >"$key_path")
  unset ASC_KEY_CONTENT
}

write_export_options() {
  export_options="$build_dir/ExportOptions.plist"
  cat >"$export_options" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>signingStyle</key><string>automatic</string>
  <key>teamID</key><string>$TEAM_ID</string>
  <key>manageAppVersionAndBuildNumber</key><false/>
  <key>uploadSymbols</key><true/>
</dict>
</plist>
PLIST
}

prepare_clean_checkout() {
  work="$build_dir/source"
  git -C "$repo" worktree add --quiet --detach "$work" "$sha"
  (cd "$work" && pnpm install --frozen-lockfile)
}

# The shell's own EXPO_PUBLIC_* values would win over platforms/tvos/app/.env.production.
export_release_environment() {
  export EXPO_TV=1
  export PARTYROUND_TV_BUILD_NUMBER=$build
  export EXPO_PUBLIC_PARTYROUND_WEB_URL=$PRODUCTION_WEB_URL
  export EXPO_PUBLIC_PARTYROUND_API_URL=$PRODUCTION_API_URL
  export EXPO_PUBLIC_PARTYROUND_DISPLAY=live
}

generate_native_project() {
  (cd "$work/platforms/tvos/app" && pnpm exec expo prebuild --platform ios --clean)
}

# The archive is always built unsigned: automatic signing at archive time asks for a tvOS
# development profile, which needs a registered Apple TV in the team. Distribution signing
# happens at export, through the App Store Connect key, and needs no device.
archive_app() {
  (
    cd "$work/platforms/tvos/app/ios"
    xcodebuild -workspace "$SCHEME.xcworkspace" -scheme "$SCHEME" -configuration Release \
      -destination generic/platform=tvOS -archivePath "$archive" \
      archive CODE_SIGNING_ALLOWED=NO DEVELOPMENT_TEAM="$TEAM_ID"
  )
}

plist_value() {
  /usr/libexec/PlistBuddy -c "Print :$1" "$archive/Products/Applications/$SCHEME.app/Info.plist"
}

verify_archive() {
  local app="$archive/Products/Applications/$SCHEME.app"
  local bundle="$app/main.jsbundle"
  if [[ "$(plist_value CFBundleVersion)" != "$build" ]]; then
    echo "The archive's CFBundleVersion is not $build; stopping." >&2
    exit 1
  fi
  if [[ "$(plist_value ITSAppUsesNonExemptEncryption)" != false ]]; then
    echo "The archive does not declare ITSAppUsesNonExemptEncryption = NO; stopping." >&2
    exit 1
  fi
  # The localhost default stays in the bundle as a fallback; the inlined API URL proves the
  # production values reached it.
  if ! grep -qaF "$PRODUCTION_API_URL" "$bundle"; then
    echo "The JavaScript bundle does not point at $PRODUCTION_API_URL; stopping." >&2
    exit 1
  fi
  echo "Archive checked: build $build, version $(plist_value CFBundleShortVersionString)."
}

export_and_upload() {
  xcodebuild -exportArchive -archivePath "$archive" -exportOptionsPlist "$export_options" \
    -exportPath "$build_dir/export" \
    -allowProvisioningUpdates \
    -authenticationKeyPath "$key_path" \
    -authenticationKeyID "$ASC_KEY_ID" \
    -authenticationKeyIssuerID "$ASC_ISSUER_ID"
}

prune_old_builds() {
  local old
  while IFS= read -r old; do
    rm -rf "$old"
  done < <(
    find "$state_dir" -mindepth 1 -maxdepth 1 -type d -name '[0-9]*-*' |
      sort -r | tail -n "+$((KEPT_BUILDS + 1))"
  )
}

repo=$(git rev-parse --show-toplevel)
cd "$repo"
sha=$(git rev-parse HEAD)
build=${build:-$(next_build_number)}
require_build_number
if ((!unsigned)); then
  require_key_environment
fi
state_dir=${PARTYROUND_RELEASE_DIR:-${XDG_STATE_HOME:-$HOME/.local/state}/partyround/testflight}
build_dir="$state_dir/$build-${sha:0:9}"
archive="$build_dir/$SCHEME.xcarchive"
mkdir -p "$state_dir"

acquire_lock
trap clean_up EXIT
mkdir -p "$build_dir"
if ((!unsigned)); then
  write_authentication_key
  write_export_options
fi
exec > >(tee -a "$build_dir/build.log") 2>&1
stay_awake

echo "== Apple TV build $build of ${sha:0:9} against $PRODUCTION_WEB_URL"
warn_about_local_changes
prepare_clean_checkout
export_release_environment
generate_native_project
archive_app
verify_archive
if ((unsigned)); then
  echo "Unsigned archive at $archive; nothing was uploaded."
  exit 0
fi

export_and_upload
touch "$build_dir/uploaded"
rm -rf "$archive" "$build_dir/export"
prune_old_builds
echo "Uploaded Apple TV build $build to TestFlight; log: $build_dir/build.log"
echo "Confirm the build in App Store Connect before telling testers."
