#!/usr/bin/env bash
# Renders the Apple TV store art (layered app icon and Top Shelf images) from the SVG sources
# in src/, the logo and the website's 3D props. app.config.ts hands the results to config-tv,
# which writes them into the asset catalog on `expo prebuild`.
#
# Needs rsvg-convert and ffmpeg. macOS only: the wordmark is set in the system font (SF), as
# on the TV itself. Run from the repo root: platforms/tvos/release/store/build-store-assets.sh
set -euo pipefail

STORE_DIR="platforms/tvos/release/store"
SOURCE_DIR="$STORE_DIR/src"
OUTPUT_DIR="$STORE_DIR/images"
PROP_DIR="platforms/web/app/static/images/props"
BRAND_MARK="platforms/web/app/static/images/brand-mark.svg"
# The logo taken apart for the layered app icon, built by display-model's build-marks.sh.
BRAND_ICON_PARTS="client/display/model/assets/marks/icon"
# Alpha below this (of 255) counts as empty when trimming: soft shadows fade out around it.
ALPHA_FLOOR=12

PROPS=(game-room-hero mystery-role-token timer-puck)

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

visible_crop() {
  local source="$1"
  ffmpeg -hide_banner -i "$source" \
    -vf "alphaextract,format=gray,cropdetect=limit=${ALPHA_FLOOR}:round=2:reset=0:skip=0" \
    -f null - 2>&1 | grep -o 'crop=[0-9:]*' | tail -1
}

# librsvg only loads images next to the SVG, so sources and props meet in one folder.
stage_sources() {
  local stage="$1"
  cp "$SOURCE_DIR"/*.svg "$BRAND_MARK" "$BRAND_ICON_PARTS"/*.svg "$stage/"
  local prop
  for prop in "${PROPS[@]}"; do
    local source="$PROP_DIR/$prop.png"
    ffmpeg -loglevel error -y -i "$source" -vf "$(visible_crop "$source")" "$stage/$prop.png"
  done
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
