#!/usr/bin/env bash
# Builds the demo's sample pictures from their SVG sources as lossy WebP, the format both big
# screens already ship for props. They stand in for pictures from a pack, so they stay 4:3 like
# the pictures the server draws.
#
# Needs rsvg-convert and ffmpeg with libwebp. Run from the repo root:
# packages/display/model/scripts/build-pictures.sh
set -euo pipefail

SOURCE_DIR="packages/display/model/assets/pictures/src"
OUTPUT_DIR="packages/display/model/assets/pictures"
# Sharp on a 4K panel at the largest box a stage gives a picture (about 700 of 1920 points).
WIDTH=1200
WEBP_QUALITY=85

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

for source in "$SOURCE_DIR"/*.svg; do
  name="$(basename "$source" .svg)"
  rsvg-convert -w "$WIDTH" "$source" -o "$work/$name.png"
  ffmpeg -loglevel error -y -i "$work/$name.png" \
    -c:v libwebp -quality "$WEBP_QUALITY" "$OUTPUT_DIR/$name.webp"
  echo "$name"
done
