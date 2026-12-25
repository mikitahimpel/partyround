import { toCss } from "../color/oklch.ts";
import { playerColors, themes, type ThemeName } from "../color/themes.ts";
import { elevation } from "../elevation.ts";
import type { Declaration } from "./declaration.ts";

function colorDeclarations(theme: ThemeName): ReadonlyArray<Declaration> {
  return Object.entries(themes[theme]).map(([role, color]): Declaration => [
    `color-${role}`,
    toCss(color),
  ]);
}

function playerDeclarations(): ReadonlyArray<Declaration> {
  return playerColors.map((color, index): Declaration => [
    `color-player-${index + 1}`,
    toCss(color),
  ]);
}

function elevationDeclarations(theme: ThemeName): ReadonlyArray<Declaration> {
  const { shadows, edgeHighlight } = elevation[theme];
  const levels = Object.entries(shadows).map(([level, shadow]): Declaration => [
    `shadow-${level}`,
    shadow,
  ]);
  return [
    ...levels,
    ["shadow-edge", edgeHighlight],
    ["shadow-popover", `${edgeHighlight}, ${shadows.lg}`],
    ["shadow-dialog", `${edgeHighlight}, ${shadows.xl}`],
  ];
}

export function themeDeclarations(theme: ThemeName): ReadonlyArray<Declaration> {
  return [...colorDeclarations(theme), ...playerDeclarations(), ...elevationDeclarations(theme)];
}
