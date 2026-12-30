import { games } from "../color/games.ts";
import { answerColors, stage } from "../color/stage.ts";
import { toCss, withAlpha } from "../color/oklch.ts";
import { durations, easings, springs, cubicBezierCss } from "../motion/motion.ts";
import { springSettleMs, springToCssEasing } from "../motion/spring.ts";
import { focusRing, press, shapes } from "../material.ts";
import { radii } from "../radius.ts";
import { spacingPx, spacingSteps, SPACING_UNIT_PX } from "../spacing.ts";
import { fontFamilies, fontWeights, typeScale, type TypeStyle } from "../typography.ts";
import { px, rem, type Declaration } from "./declaration.ts";

function stepName(step: number): string {
  return String(step).replace(".", "_");
}

function typeDeclarations(role: string, style: TypeStyle): ReadonlyArray<Declaration> {
  return [
    [`text-${role}`, rem(style.sizePx)],
    [`text-${role}--line-height`, rem(style.lineHeightPx)],
    [`text-${role}--letter-spacing`, `${style.trackingEm}em`],
    [`text-${role}--font-weight`, String(style.weight)],
  ];
}

function fontDeclarations(): ReadonlyArray<Declaration> {
  const families: ReadonlyArray<Declaration> = [
    ["font-sans", fontFamilies.sans.join(", ")],
    ["font-mono", fontFamilies.mono.join(", ")],
  ];
  const weights = Object.entries(fontWeights).map(([name, weight]): Declaration => [
    `font-weight-${name}`,
    String(weight),
  ]);
  const roles = Object.entries(typeScale).flatMap(([role, style]) => typeDeclarations(role, style));
  return [...families, ...weights, ...roles];
}

function spacingDeclarations(): ReadonlyArray<Declaration> {
  const scale = spacingSteps.map((step): Declaration => [
    `space-${stepName(step)}`,
    rem(spacingPx(step)),
  ]);
  return [["spacing", rem(SPACING_UNIT_PX)], ["space-px", "1px"], ...scale];
}

function radiusDeclarations(): ReadonlyArray<Declaration> {
  return Object.entries(radii).map(([name, value]): Declaration => [`radius-${name}`, px(value)]);
}

function shapeDeclarations(): ReadonlyArray<Declaration> {
  return Object.entries(shapes).map(([name, value]): Declaration => [`radius-${name}`, px(value)]);
}

function pressDeclarations(): ReadonlyArray<Declaration> {
  return [
    ["press-scale", String(press.scale)],
    ["press-scale-row", String(press.rowScale)],
    ["duration-press", `${press.durationMs}ms`],
  ];
}

function focusDeclarations(): ReadonlyArray<Declaration> {
  return [
    ["focus-ring-width", px(focusRing.widthPx)],
    ["focus-ring-offset", px(focusRing.offsetPx)],
  ];
}

// Faces and answer keys are pieces on the table, not the page: they read the same in both themes.
function stageDeclarations(): ReadonlyArray<Declaration> {
  const answers = answerColors.map((color, index): Declaration => [
    `color-answer-${index + 1}`,
    toCss(color),
  ]);
  return [
    ["color-face", toCss(stage.cream)],
    ["color-face-ink", toCss(stage.ink)],
    ["color-face-ink-muted", toCss(stage.inkMuted)],
    ["color-live", toCss(stage.live)],
    ...answers,
  ];
}

function motionDeclarations(): ReadonlyArray<Declaration> {
  const timing = Object.entries(durations).map(([name, value]): Declaration => [
    `duration-${name}`,
    `${value}ms`,
  ]);
  const curves = Object.entries(easings).map(([name, curve]): Declaration => [
    `ease-${name}`,
    cubicBezierCss(curve),
  ]);
  const springCurves = Object.entries(springs).flatMap(([name, spring]): Declaration[] => [
    [`ease-spring-${name}`, springToCssEasing(spring)],
    [`duration-spring-${name}`, `${springSettleMs(spring)}ms`],
  ]);
  return [...timing, ...curves, ...springCurves];
}

// A soft tint of a game's colour, for a selected tile or a badge behind its name.
const GAME_SOFT_ALPHA = 0.16;

// Game colours read the same in both themes: they paint objects, not the page.
function gameDeclarations(): ReadonlyArray<Declaration> {
  return Object.entries(games).flatMap(([game, colors]): ReadonlyArray<Declaration> => [
    [`color-game-${game}`, toCss(colors.base)],
    [`color-game-${game}-soft`, toCss(withAlpha(colors.base, GAME_SOFT_ALPHA))],
    [`color-game-${game}-partner`, toCss(colors.partner)],
  ]);
}

export function baseDeclarations(): ReadonlyArray<Declaration> {
  return [
    ...gameDeclarations(),
    ...stageDeclarations(),
    ...fontDeclarations(),
    ...spacingDeclarations(),
    ...radiusDeclarations(),
    ...shapeDeclarations(),
    ...motionDeclarations(),
    ...pressDeclarations(),
    ...focusDeclarations(),
  ];
}
