import { springProgress, springs, springSettleMs, type SpringName } from "@partyround/tokens";

/** The spring as an easing over its settle time, for Svelte's `easing`. */
export function springEasing(name: SpringName): (t: number) => number {
  const spring = springs[name];
  const settleMs = springSettleMs(spring);
  return (t) => springProgress(spring, t * settleMs);
}

export function springDuration(name: SpringName): number {
  return springSettleMs(springs[name]);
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
