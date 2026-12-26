import { radii, type RadiusName, spacingPx, type SpacingStep } from "@partyround/design-tokens";

// tvOS HIG safe area for a 1920×1080 pt screen: TVs overscan up to 60 pt top and bottom and
// 80 pt at the sides, so nothing important is drawn there.
export const tvSafeArea = {
  top: 60,
  bottom: 60,
  horizontal: 80,
} as const;

// Spacing and radii grow with the type so proportions match the web design.
export const TV_LAYOUT_SCALE = 2;

export function tvSpace(step: SpacingStep): number {
  return spacingPx(step) * TV_LAYOUT_SCALE;
}

export function tvRadius(name: Exclude<RadiusName, "full">): number {
  return radii[name] * TV_LAYOUT_SCALE;
}

export const TV_ROUND_RADIUS = radii.full;
