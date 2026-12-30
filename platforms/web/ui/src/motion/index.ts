import {
  springProgress,
  springs,
  springSettleMs,
  type SpringName,
} from "@partyround/tokens";
import { prefersReducedMotion } from "svelte/motion";
import type { TransitionConfig } from "svelte/transition";

/**
 * Svelte transitions on the token springs, the same springs the TV runs in Reanimated and the
 * CSS runs as `--ease-spring-*`. With Reduce Motion on, each one becomes a short crossfade: the
 * change is still shown, nothing travels.
 */

// A crossfade short enough to read as a change of state, not as motion.
const REDUCED_FADE_MS = 150;
// Entrances start this close to their place: nothing appears from nothing, nothing flies far.
const ENTER_SCALE = 0.96;
const ENTER_BLUR_PX = 6;

export type SpringTransition = {
  readonly delay?: number;
  readonly spring?: SpringName;
};

/** The spring as an easing over its settle time, for Svelte's `easing`. */
export function springEasing(name: SpringName): (t: number) => number {
  const spring = springs[name];
  const settleMs = springSettleMs(spring);
  return (t) => springProgress(spring, t * settleMs);
}

export function springDuration(name: SpringName): number {
  return springSettleMs(springs[name]);
}

function reducedFade(delay: number): TransitionConfig {
  return { delay, duration: REDUCED_FADE_MS, css: (t) => `opacity: ${t}` };
}

/**
 * Something arriving: it fades in from a little smaller and slightly blurred, the blur hiding
 * the crossfade. Lists pass a stagger as `delay`.
 */
export function enter(_node: Element, options: SpringTransition = {}): TransitionConfig {
  const delay = options.delay ?? 0;
  if (prefersReducedMotion.current) {
    return reducedFade(delay);
  }
  const name = options.spring ?? "default";
  return {
    delay,
    duration: springDuration(name),
    easing: springEasing(name),
    css: (t, u) =>
      [
        `opacity: ${Math.min(t, 1)}`,
        `transform: scale(${1 - (1 - ENTER_SCALE) * u})`,
        `filter: blur(${Math.max(u, 0) * ENTER_BLUR_PX}px)`,
      ].join("; "),
  };
}

/** Something leaving: faster than it came, and no spring, so it never bounces on the way out. */
export function exit(_node: Element, options: SpringTransition = {}): TransitionConfig {
  const delay = options.delay ?? 0;
  if (prefersReducedMotion.current) {
    return reducedFade(delay);
  }
  return {
    delay,
    duration: springDuration("snappy") / 2,
    css: (t, u) => `opacity: ${t}; filter: blur(${u * ENTER_BLUR_PX}px)`,
  };
}

// The gap between list items entering one after another, shrinking so a long list still lands
// together: 40, 35, 30, … and never under 15ms.
const STAGGER_FIRST_MS = 40;
const STAGGER_STEP_MS = 5;
const STAGGER_MIN_MS = 15;

/** When item `index` of a list starts entering. */
export function staggerDelay(index: number): number {
  let delay = 0;
  for (let step = 0; step < index; step += 1) {
    delay += Math.max(STAGGER_FIRST_MS - step * STAGGER_STEP_MS, STAGGER_MIN_MS);
  }
  return delay;
}
