import { springs } from "@partyround/design-tokens";
import { cubicOut, backOut } from "svelte/easing";
import { prefersReducedMotion } from "svelte/motion";
import { fade, fly, type TransitionConfig } from "svelte/transition";

const MILLIS_PER_SECOND = 1000;
// The TV's springs, read as durations: the stage settles in the same time on both screens.
const ENTER_MS = springs.default.response * MILLIS_PER_SECOND;
const CELEBRATE_MS = springs.bouncy.response * MILLIS_PER_SECOND;
// How far a stage rises while it fades in, as Reanimated's FadeInDown does.
const STAGE_RISE = 24;

// Every animation follows the system's Reduce Motion setting: it jumps to its end instead.
const timed = (duration: number) => (prefersReducedMotion.current ? 0 : duration);

/** A stage coming on screen: it fades in while settling a short way up. */
export const stageIn = (node: Element): TransitionConfig =>
  fly(node, { y: STAGE_RISE, duration: timed(ENTER_MS), easing: cubicOut });

export const stageOut = (node: Element): TransitionConfig =>
  fade(node, { duration: timed(ENTER_MS / 2) });

/** A pill, chip or token joining a row, staggered by `delay`. */
export const itemIn = (node: Element, delay = 0): TransitionConfig =>
  fade(node, { delay: timed(delay), duration: timed(ENTER_MS), easing: cubicOut });

/** A celebratory entrance (the podium), delayed so items land one after another. */
export const celebrateIn = (node: Element, delay = 0): TransitionConfig =>
  fly(node, { y: STAGE_RISE, delay: timed(delay), duration: timed(CELEBRATE_MS), easing: backOut });

/** Rows sliding when scores reorder. */
export const reorderMs = (): number => timed(ENTER_MS);
