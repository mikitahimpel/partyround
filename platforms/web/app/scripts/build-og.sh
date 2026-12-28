#!/usr/bin/env bash
# Renders the link preview image (og:image) from og/og-image.svg, the logo and the props
# collage. Run it again after the logo changes (display-model's build-marks.sh).
#
# Needs rsvg-convert and ffmpeg. macOS only: the wordmark is set in the system font (SF), as on
# the store art. Run from the repo root: platforms/web/app/scripts/build-og.sh
set -euo pipefail

APP_DIR="platforms/web/app"
OUTPUT="$APP_DIR/static/images/og-image.png"

# librsvg only loads images next to the SVG, so the source and its images meet in one folder.
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
cp "$APP_DIR/og/og-image.svg" "$APP_DIR/static/images/brand-mark.svg" \
  "$APP_DIR/static/images/props/game-props-collage.png" "$stage/"
rsvg-convert "$stage/og-image.svg" -o "$stage/og-image.png"
# Link previews are opaque; an alpha channel only adds bytes.
ffmpeg -loglevel error -y -i "$stage/og-image.png" -pix_fmt rgb24 "$OUTPUT"
echo "$OUTPUT"
