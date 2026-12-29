import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Every radius and colour in a component's styles comes from a token, so the app keeps one
// radius scale and one palette. Values are defined once, in @partyround/tokens and
// @partyround/ui/foundation.css; this test fails when a <style> block writes one by hand.

// import.meta.url is a Vite `/@fs/` URL under jsdom; the dirname is a real path.
const WEB_ROOT = join(import.meta.dirname, "../..");
const SOURCE_DIRS = ["app/src", "ui/src"];

/** Files that may keep raw values, each with the reason. Shrink this list; don't grow it. */
const ALLOWED: Readonly<Record<string, string>> = {
  // The TV screen is drawn on a fixed 1920×1080 stage and scaled as a whole, so its shapes are
  // measured in stage pixels, not in the app's rem-based tokens.
  "app/src/lib/modules/display/kit/seat-chip.svelte": "1080p stage pixels",
  "app/src/lib/modules/display/kit/qr-plate.svelte": "1080p stage pixels",
  "app/src/lib/modules/display/kit/stage-card.svelte": "1080p stage pixels",
  "app/src/lib/modules/display/screens/lobby-stage.svelte": "1080p stage pixels",
  "app/src/lib/modules/display/browser/display-chrome.svelte": "1080p stage pixels",
  "app/src/lib/modules/display/screen/results-screen.svelte": "1080p stage pixels",
  "app/src/lib/modules/display/screen/deal.svelte": "1080p stage pixels",
  "app/src/lib/modules/display/screen/person-card.svelte": "1080p stage pixels",
  // Ink and edge drawn on top of any of the eight player colours, in both themes.
  "ui/src/avatar/player-avatar.svelte": "ink on player colours",
  // The catalog prints raw values next to the tokens that hold them.
  "app/src/lib/modules/design-catalog/color-section.svelte": "shows raw values",
};

const RAW_RADIUS = /border(?:-[a-z]+)*-radius:\s*[^;]*\b\d*\.?\d+(?:px|rem|em)\b/g;
const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/g;
const STYLE_BLOCK = /<style[^>]*>([\s\S]*?)<\/style>/g;

function svelteFiles(dir: string): Array<string> {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return svelteFiles(path);
    return entry.name.endsWith(".svelte") ? [path] : [];
  });
}

function stylesOf(source: string): string {
  return [...source.matchAll(STYLE_BLOCK)].map((match) => match[1]).join("\n");
}

function violations(pattern: RegExp): Array<string> {
  const files = SOURCE_DIRS.flatMap((dir) => svelteFiles(join(WEB_ROOT, dir)));
  return files.flatMap((file) => {
    const path = relative(WEB_ROOT, file);
    if (path in ALLOWED) return [];
    const found = stylesOf(readFileSync(file, "utf8")).match(pattern) ?? [];
    return found.map((value) => `${path}: ${value}`);
  });
}

describe("component styles", () => {
  it("take radii from the radius tokens", () => {
    expect(violations(RAW_RADIUS)).toEqual([]);
  });

  it("take colours from the colour tokens", () => {
    expect(violations(RAW_COLOR)).toEqual([]);
  });
});
