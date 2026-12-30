import { toHex } from "../color/oklch.ts";
import { answerColors, stage, type StageColorName } from "../color/stage.ts";
import { components } from "../components.ts";
import { materials, press, shapes, type Material, type MaterialName } from "../material.ts";
import { springs, type SpringName } from "../motion/motion.ts";
import type { Spring } from "../motion/spring.ts";

/** React Native's `boxShadow` entry (new architecture), which takes `inset` like CSS. */
export type NativeShadow = {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blurRadius: number;
  readonly spreadDistance: number;
  readonly color: string;
  readonly inset: boolean;
};

/** Reanimated's spring config: a damping ratio and a perceptual duration in ms. */
export type NativeSpring = {
  readonly dampingRatio: number;
  readonly duration: number;
};

const MILLIS_PER_SECOND = 1000;
const EDGE_LIGHT_WIDTH = 1;

export function nativeSpring(spring: Spring): NativeSpring {
  return {
    dampingRatio: spring.damping,
    duration: Math.round(spring.response * MILLIS_PER_SECOND),
  };
}

/** The same layers as the web's `--elevation-*`, in the same order: the edge light first. */
export function nativeMaterial(material: Material): ReadonlyArray<NativeShadow> {
  const edge: NativeShadow = {
    offsetX: 0,
    offsetY: EDGE_LIGHT_WIDTH,
    blurRadius: 0,
    spreadDistance: 0,
    color: toHex(material.edgeLight),
    inset: true,
  };
  const below = material.shadows.map(
    (shadow): NativeShadow => ({
      offsetX: shadow.x,
      offsetY: shadow.y,
      blurRadius: shadow.blur,
      spreadDistance: shadow.spread,
      color: toHex(shadow.color),
      inset: false,
    }),
  );
  return [edge, ...below];
}

function mapValues<K extends string, A, B>(
  record: Readonly<Record<K, A>>,
  f: (value: A) => B,
): Record<K, B> {
  const entries = Object.entries(record) as Array<[K, A]>;
  return Object.fromEntries(entries.map(([key, value]) => [key, f(value)])) as Record<K, B>;
}

// A living room is dark; the TV always uses the dark materials so it never glares.
const TV_THEME = "dark";

/**
 * The tokens as the TV reads them: hex colours, `boxShadow` arrays, radii in points and
 * Reanimated springs. Built from the same sources as `tokens.css`; `platforms.test.ts` checks
 * that both say the same thing.
 */
export const nativeTokens = {
  stage: mapValues<StageColorName, (typeof stage)[StageColorName], string>(stage, toHex),
  answerColors: answerColors.map(toHex),
  elevation: mapValues<MaterialName, Material, ReadonlyArray<NativeShadow>>(
    materials[TV_THEME],
    nativeMaterial,
  ),
  radius: shapes,
  press,
  springs: mapValues<SpringName, Spring, NativeSpring>(springs, nativeSpring),
  components,
} as const;
