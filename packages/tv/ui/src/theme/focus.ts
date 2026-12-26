import { springs, type Spring } from "@partyround/design-tokens";

export type TvSpringConfig = {
  readonly dampingRatio: number;
  readonly duration: number;
};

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
