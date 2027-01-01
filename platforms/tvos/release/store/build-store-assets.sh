#!/usr/bin/env bash
# Renders the Apple TV store art (layered app icon and Top Shelf images) from the SVG sources
# in src/: the PartyRound logo's three domes (from client/display/model/src/marks/marks.ts) on
# the logo's dark tile. app.config.ts hands the results to config-tv, which writes them into
# the asset catalog on `expo prebuild`.
#
# Needs rsvg-convert and ffmpeg. macOS only: the wordmark is set in the system font (SF), as
# on the TV itself. Run from the repo root: platforms/tvos/release/store/build-store-assets.sh
set -euo pipefail

STORE_DIR="platforms/tvos/release/store"
SOURCE_DIR="$STORE_DIR/src"
OUTPUT_DIR="$STORE_DIR/images"
# name source width height fill, where fill is "opaque" for layers App Store validation
# rejects with transparency (the icon's back layer and the Top Shelf images).
TARGETS=(
  "icon-back-400x240 icon-back 400 240 opaque"
  "icon-back-800x480 icon-back 800 480 opaque"
  "icon-back-1280x768 icon-back 1280 768 opaque"
  "icon-middle-400x240 icon-middle 400 240 alpha"
  "icon-middle-800x480 icon-middle 800 480 alpha"
  "icon-middle-1280x768 icon-middle 1280 768 alpha"
  "icon-front-400x240 icon-front 400 240 alpha"
  "icon-front-800x480 icon-front 800 480 alpha"
  "icon-front-1280x768 icon-front 1280 768 alpha"
  "top-shelf-1920x720 top-shelf 1920 720 opaque"
  "top-shelf-3840x1440 top-shelf 3840 1440 opaque"
  "top-shelf-wide-2320x720 top-shelf-wide 2320 720 opaque"
  "top-shelf-wide-4640x1440 top-shelf-wide 4640 1440 opaque"
)

# librsvg only loads images next to the SVG (the wide Top Shelf embeds the standard one).
stage_sources() {
  local stage="$1"
  cp "$SOURCE_DIR"/*.svg "$stage/"
}

render_target() {
  local stage="$1" name="$2" source="$3" width="$4" height="$5" fill="$6"
  local rendered="$stage/$name.png"
  rsvg-convert --width "$width" --height "$height" "$stage/$source.svg" -o "$rendered"
  if [[ "$fill" == opaque ]]; then
    ffmpeg -loglevel error -y -i "$rendered" -pix_fmt rgb24 "$OUTPUT_DIR/$name.png"
  else
    cp "$rendered" "$OUTPUT_DIR/$name.png"
  fi
  echo "$name"
}

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
mkdir -p "$OUTPUT_DIR"
stage_sources "$stage"
for target in "${TARGETS[@]}"; do
  read -r name source width height fill <<<"$target"
  render_target "$stage" "$name" "$source" "$width" "$height" "$fill"
done
