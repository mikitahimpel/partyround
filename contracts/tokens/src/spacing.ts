export const SPACING_UNIT_PX = 4;

// Steps are multiples of the 4px unit; half steps (0.5, 1.5, …) exist for hairline nudges.
export const spacingSteps = [
  0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32,
] as const;

export type SpacingStep = (typeof spacingSteps)[number];

export function spacingPx(step: SpacingStep): number {
  return step * SPACING_UNIT_PX;
}
