#!/usr/bin/env bash
# Builds the game tokens and the PartyRound logo from src/marks/marks.ts, which draws them from
# the colour tokens:
#   assets/marks/<name>.svg                       the vector sources
#   assets/marks/<name>.webp                      the TV's bitmaps (tvos-ui bundles them)
#   platforms/web/app/static/images/marks/        the website's copies
#   platforms/web/app/static/images/brand-mark.svg  the favicon, the header and the store art
#   platforms/web/app/static/images/apple-touch-icon.png  the iOS home screen icon
#   assets/marks/icon/partyround-square.svg      the logo without corners, for that icon
# Run it again after changing a game colour or a mark, then commit the results.
#
# Needs Node 26, rsvg-convert and ffmpeg with libwebp. Run from the repo root:
# client/display/model/scripts/build-marks.sh
set -euo pipefail

MODEL_DIR="client/display/model"
OUTPUT_DIR="$MODEL_DIR/assets/marks"
WEB_DIR="platforms/web/app/static/images/marks"
WEB_BRAND_MARK="platforms/web/app/static/images/brand-mark.svg"
WEB_TOUCH_ICON="platforms/web/app/static/images/apple-touch-icon.png"
# iOS asks for 180×180 and rounds the corners itself.
TOUCH_ICON_PIXELS=180
# The TV draws a mark at most this wide (the stage's biggest token, on a 4K panel at 2x).
TV_PIXELS=512
# High enough that the gloss and gold rims show no banding.
WEBP_QUALITY=90

mkdir -p "$OUTPUT_DIR" "$WEB_DIR"
node "$MODEL_DIR/scripts/write-marks.ts" "$OUTPUT_DIR" >/dev/null

for source in "$OUTPUT_DIR"/*.svg; do
  name="$(basename "$source" .svg)"
  bitmap="$(mktemp -t "$name").png"
  rsvg-convert --width "$TV_PIXELS" --height "$TV_PIXELS" "$source" -o "$bitmap"
  ffmpeg -loglevel error -y -i "$bitmap" \
    -c:v libwebp -quality "$WEBP_QUALITY" -pix_fmt yuva420p "$OUTPUT_DIR/$name.webp"
  rm "$bitmap"
  cp "$source" "$WEB_DIR/$name.svg"
  echo "$name"
done
cp "$OUTPUT_DIR/partyround.svg" "$WEB_BRAND_MARK"
touch_icon="$(mktemp -t touch-icon).png"
rsvg-convert --width "$TOUCH_ICON_PIXELS" --height "$TOUCH_ICON_PIXELS" \
  "$OUTPUT_DIR/icon/partyround-square.svg" -o "$touch_icon"
# App icons must be opaque.
ffmpeg -loglevel error -y -i "$touch_icon" -pix_fmt rgb24 "$WEB_TOUCH_ICON"
rm "$touch_icon"
