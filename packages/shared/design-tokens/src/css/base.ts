import { durations, easings, springs, cubicBezierCss } from "../motion/motion.ts";
import { springSettleMs, springToCssEasing } from "../motion/spring.ts";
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

export function baseDeclarations(): ReadonlyArray<Declaration> {
  return [
    ...fontDeclarations(),
    ...spacingDeclarations(),
    ...radiusDeclarations(),
    ...motionDeclarations(),
  ];
}
