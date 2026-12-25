import type { Spring } from "./spring.ts";

export type CubicBezier = readonly [x1: number, y1: number, x2: number, y2: number];

// Interface motion stays under 300ms; exits run faster than entrances.
export const durations = {
  instant: 0,
  fast: 120,
  base: 180,
  slow: 240,
  enter: 220,
  exit: 160,
} as const;

export const easings = {
  out: [0.23, 1, 0.32, 1],
  "in-out": [0.77, 0, 0.175, 1],
  drawer: [0.32, 0.72, 0, 1],
  standard: [0.25, 0.1, 0.25, 1],
} as const satisfies Record<string, CubicBezier>;

export const springs = {
  default: { damping: 1, response: 0.35 },
  snappy: { damping: 1, response: 0.25 },
  bouncy: { damping: 0.8, response: 0.4 },
} as const satisfies Record<string, Spring>;

export type DurationName = keyof typeof durations;
export type EasingName = keyof typeof easings;
export type SpringName = keyof typeof springs;

export function cubicBezierCss(curve: CubicBezier): string {
  return `cubic-bezier(${curve.join(", ")})`;
}
