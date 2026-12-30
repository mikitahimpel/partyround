import { describe, expect, it } from "vitest";

import { oklch, toHex } from "../color/oklch.ts";
import { renderCss } from "../css/render-css.ts";
import { springSettleMs } from "../motion/spring.ts";
import { nativeTokens, type NativeShadow } from "./native-tokens.ts";

// The web reads tokens.css and the TV reads nativeTokens. This test reads what each platform
// actually gets and checks they agree, so a change to one output can't drift from the other.

const CSS = renderCss();
const VARIABLE = /--([a-z0-9_-]+):\s*([^;]+);/g;
const OKLCH = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/;
const SHADOW =
  /^(inset )?(-?\d+)(?:px)? (-?\d+)(?:px)? (-?\d+)(?:px)? (-?\d+)(?:px)? (oklch\(.+\))$/;
const BASE_BLOCK = ":root {";
const DARK_BLOCK = '[data-theme="dark"] {';

function variablesIn(header: string): ReadonlyMap<string, string> {
  const start = CSS.indexOf(`\n${header}`);
  const end = CSS.indexOf("\n}", start);
  const block = CSS.slice(start, end);
  return new Map([...block.matchAll(VARIABLE)].map((match) => [match[1], match[2].trim()]));
}

const base = variablesIn(BASE_BLOCK);
const dark = variablesIn(DARK_BLOCK);

function read(variables: ReadonlyMap<string, string>, name: string): string {
  const value = variables.get(name);
  if (value === undefined) {
    throw new Error(`tokens.css has no --${name}`);
  }
  return value;
}

// Both outputs round colours: the CSS to 4 decimals of OKLCH, the TV to sRGB bytes. Compared
// as sRGB bytes, a colour may differ by one step from the rounding and no more.
const BYTE_TOLERANCE = 1;

function bytes(hex: string): ReadonlyArray<number> {
  return [1, 3, 5, 7]
    .filter((index) => index < hex.length)
    .map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
}

function cssColorAsHex(css: string): string {
  const match = OKLCH.exec(css);
  if (match === null) {
    throw new Error(`Not an oklch() colour: ${css}`);
  }
  const alpha = match[4] === undefined ? 1 : Number(match[4]);
  return toHex(oklch(Number(match[1]), Number(match[2]), Number(match[3]), alpha));
}

function expectSameColor(css: string, nativeHex: string): void {
  const fromCss = bytes(cssColorAsHex(css));
  const fromNative = bytes(nativeHex);
  expect(fromCss.length).toBe(fromNative.length);
  fromCss.forEach((byte, index) => {
    expect(Math.abs(byte - (fromNative[index] ?? 0))).toBeLessThanOrEqual(BYTE_TOLERANCE);
  });
}

function cssShadows(css: string): ReadonlyArray<string> {
  return css.split(/,\s*(?=inset |-?\d)/);
}

function expectSameShadow(css: string, native: NativeShadow): void {
  const match = SHADOW.exec(css.trim());
  if (match === null) {
    throw new Error(`Not a shadow layer: ${css}`);
  }
  expect(match[1] !== undefined).toBe(native.inset);
  expect([match[2], match[3], match[4], match[5]].map(Number)).toEqual([
    native.offsetX,
    native.offsetY,
    native.blurRadius,
    native.spreadDistance,
  ]);
  expectSameColor(match[6], native.color);
}

describe("web and TV tokens", () => {
  it("give both platforms the same elevations, layer by layer", () => {
    for (const [name, native] of Object.entries(nativeTokens.elevation)) {
      const layers = cssShadows(read(dark, `elevation-${name}`));
      expect(layers).toHaveLength(native.length);
      layers.forEach((layer, index) => expectSameShadow(layer, native[index]!));
    }
  });

  it("light every elevation along its top edge and never along the bottom", () => {
    for (const native of Object.values(nativeTokens.elevation)) {
      const [edge, ...below] = native;
      expect(edge).toMatchObject({ inset: true, offsetY: 1, blurRadius: 0 });
      expect(below.every((shadow) => !shadow.inset && shadow.offsetY > 0)).toBe(true);
    }
  });

  it("give both platforms the same radii", () => {
    for (const [name, radius] of Object.entries(nativeTokens.radius)) {
      expect(read(base, `radius-${name}`)).toBe(`${radius}px`);
    }
  });

  it("give both platforms the same face and answer colours", () => {
    expectSameColor(read(base, "color-face"), nativeTokens.stage.cream);
    expectSameColor(read(base, "color-face-ink"), nativeTokens.stage.ink);
    expectSameColor(read(base, "color-face-ink-muted"), nativeTokens.stage.inkMuted);
    expectSameColor(read(base, "color-live"), nativeTokens.stage.live);
    nativeTokens.answerColors.forEach((hex, index) => {
      expectSameColor(read(base, `color-answer-${index + 1}`), hex);
    });
  });

  it("give both platforms the same press", () => {
    expect(Number(read(base, "press-scale"))).toBe(nativeTokens.press.scale);
    expect(Number(read(base, "press-scale-row"))).toBe(nativeTokens.press.rowScale);
    expect(read(base, "duration-press")).toBe(`${nativeTokens.press.durationMs}ms`);
  });

  it("run the same springs: the TV's spring settles when the web's curve ends", () => {
    for (const [name, native] of Object.entries(nativeTokens.springs)) {
      const settleMs = springSettleMs({
        damping: native.dampingRatio,
        response: native.duration / 1000,
      });
      expect(read(base, `duration-spring-${name}`)).toBe(`${settleMs}ms`);
    }
  });

  it("give every component a shape and a material both platforms define", () => {
    for (const look of Object.values(nativeTokens.components)) {
      if (look.shape !== "none") {
        expect(base.has(`radius-${look.shape}`)).toBe(true);
      }
      if (look.material !== "none") {
        expect(dark.has(`elevation-${look.material}`)).toBe(true);
      }
      expect(nativeTokens.stage[look.fill]).toBeDefined();
    }
  });
});
