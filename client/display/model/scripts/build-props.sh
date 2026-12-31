#!/usr/bin/env bash
# Builds the big screens' prop images from the website's originals: each is trimmed to its
# visible pixels (so layout boxes hug the prop) and saved as lossy WebP with alpha. The face
# rectangles in src/prop-faces.ts are measured on these trimmed images; re-measure them
# whenever a source image changes.
#
# Needs ffmpeg with libwebp. Run from the repo root: client/display/model/scripts/build-props.sh
set -euo pipefail

SOURCE_DIR="platforms/web/app/static/images/props"
OUTPUT_DIR="client/display/model/assets/props"
# Alpha below this (of 255) counts as empty when trimming: soft shadows fade out around it.
ALPHA_FLOOR=12
# High enough that gold rims and gradients show no banding on a 4K panel.
WEBP_QUALITY=88

PROPS=(
  game-room-hero
  question-card-stack
  timer-puck
  quiz-podium-stage-cutout
  player-name-token
  mystery-role-token
  who-am-i-stage-cutout
  invite-code-tile
  lobby-invite-stage
  host-pass-stage-cutout
  landing-how-run-round
  board-stage
  buzzer-tiles
  bid-paddle
  forehead-card
  phone-tv
  keypad-door
  scored-card
)

visible_crop() {
  local source="$1"
  ffmpeg -hide_banner -i "$source" \
    -vf "alphaextract,format=gray,cropdetect=limit=${ALPHA_FLOOR}:round=2:reset=0:skip=0" \
    -f null - 2>&1 | grep -o 'crop=[0-9:]*' | tail -1
}

mkdir -p "$OUTPUT_DIR"
for prop in "${PROPS[@]}"; do
  source="$SOURCE_DIR/$prop.png"
  crop="$(visible_crop "$source")"
  ffmpeg -loglevel error -y -i "$source" -vf "$crop" \
    -c:v libwebp -quality "$WEBP_QUALITY" -pix_fmt yuva420p "$OUTPUT_DIR/$prop.webp"
  echo "$prop $crop"
done
