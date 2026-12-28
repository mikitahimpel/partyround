export const radii = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  "2xl": 20,
  full: 9999,
} as const;

export type RadiusName = keyof typeof radii;

/** Radius for a shape nested `insetPx` inside a parent, so both curves stay concentric. */
export function nestedRadius(outerPx: number, insetPx: number): number {
  return Math.max(outerPx - insetPx, 0);
}
