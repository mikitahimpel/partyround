import { useEffect } from "react";
import {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  ReduceMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

import { celebrateSpring, enterSpring, type TvSpringConfig } from "../theme/focus.ts";

// Every animation follows the system's Reduce Motion setting: it jumps to its end instead.
const springOf = (spring: TvSpringConfig) => ({ ...spring, reduceMotion: ReduceMotion.System });

/** A stage coming on screen: it fades in while settling a short way up. */
export const stageEnter = FadeInDown.springify()
  .dampingRatio(enterSpring.dampingRatio)
  .duration(enterSpring.duration)
  .reduceMotion(ReduceMotion.System);

export const stageExit = FadeOut.duration(enterSpring.duration / 2).reduceMotion(
  ReduceMotion.System,
);

/** A pill or token joining a row. */
export const itemEnter = FadeIn.springify()
  .dampingRatio(enterSpring.dampingRatio)
  .duration(enterSpring.duration)
  .reduceMotion(ReduceMotion.System);

/** Rows reordering when scores change. */
export const reorder = LinearTransition.springify()
  .dampingRatio(enterSpring.dampingRatio)
  .duration(enterSpring.duration)
  .reduceMotion(ReduceMotion.System);

/** A celebratory entrance (the podium), delayed so items land one after another. */
export const celebrateEnter = (delayMs: number) =>
  FadeInDown.springify()
    .dampingRatio(celebrateSpring.dampingRatio)
    .duration(celebrateSpring.duration)
    .delay(delayMs)
    .reduceMotion(ReduceMotion.System);

/** A value that springs to `target` whenever it changes, e.g. a token lighting up. */
export function useSpringTo(target: number): SharedValue<number> {
  const value = useSharedValue(target);
  useEffect(() => {
    value.value = withSpring(target, springOf(enterSpring));
  }, [target, value]);
  return value;
}
