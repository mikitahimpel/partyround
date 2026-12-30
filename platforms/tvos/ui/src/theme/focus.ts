import { nativeSpring, nativeTokens, type NativeSpring } from "@partyround/tokens";

export type TvSpringConfig = NativeSpring;

/** The token springs in Reanimated's terms; the web runs the same springs as CSS curves. */
export const reanimatedSpring = nativeSpring;

export const focusSpring = nativeTokens.springs.snappy;
export const enterSpring = nativeTokens.springs.default;
export const celebrateSpring = nativeTokens.springs.bouncy;
