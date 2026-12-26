import { springs, type Spring } from "@partyround/design-tokens";

export type TvSpringConfig = {
  readonly dampingRatio: number;
  readonly duration: number;
};

// tvOS lifts a focused card by roughly a tenth; less is lost at 3 m, more crowds neighbours.
export const FOCUS_LIFT_SCALE = 1.1;
export const FOCUS_SHADOW_OPACITY = 0.45;
export const FOCUS_SHADOW_RADIUS = 36;
export const FOCUS_SHADOW_OFFSET_Y = 18;

const MILLIS_PER_SECOND = 1000;

export function reanimatedSpring(spring: Spring): TvSpringConfig {
  return {
    dampingRatio: spring.damping,
    duration: Math.round(spring.response * MILLIS_PER_SECOND),
  };
}

export const focusSpring = reanimatedSpring(springs.snappy);
export const enterSpring = reanimatedSpring(springs.default);
export const celebrateSpring = reanimatedSpring(springs.bouncy);
