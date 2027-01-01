import { toCss } from "../color/oklch.ts";
import { playerColors, themes, type ThemeName } from "../color/themes.ts";
import { elevation } from "../elevation.ts";
import { materials, wells, type Material, type ShadowLayer } from "../material.ts";
import { px, type Declaration } from "./declaration.ts";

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
  const { shadows, edgeHighlight, dockShadow } = elevation[theme];
  const levels = Object.entries(shadows).map(([level, shadow]): Declaration => [
    `shadow-${level}`,
    shadow,
  ]);
  return [
    ...levels,
    ["shadow-edge", edgeHighlight],
    ["shadow-popover", `${edgeHighlight}, ${shadows.lg}`],
    ["shadow-dialog", `${edgeHighlight}, ${shadows.xl}`],
    ["shadow-dock", `${edgeHighlight}, ${dockShadow}`],
  ];
}

function shadowCss(shadow: ShadowLayer): string {
  const geometry = [shadow.x, shadow.y, shadow.blur, shadow.spread].map(px).join(" ");
  return `${geometry} ${toCss(shadow.color)}`;
}

/** The top-edge light as an inset shadow, then the shadows below. */
export function materialCss(material: Material): string {
  const edge = `inset 0 1px 0 0 ${toCss(material.edgeLight)}`;
  return [edge, ...material.shadows.map(shadowCss)].join(", ");
}

function materialDeclarations(theme: ThemeName): ReadonlyArray<Declaration> {
  const raised = Object.entries(materials[theme]).map(([name, material]): Declaration => [
    `elevation-${name}`,
    materialCss(material),
  ]);
  return [...raised, ["elevation-well", `inset ${shadowCss(wells[theme])}`]];
}

export function themeDeclarations(theme: ThemeName): ReadonlyArray<Declaration> {
  return [
    ...colorDeclarations(theme),
    ...playerDeclarations(),
    ...elevationDeclarations(theme),
    ...materialDeclarations(theme),
  ];
}
