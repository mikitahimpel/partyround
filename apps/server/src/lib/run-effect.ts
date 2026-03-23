import { Effect, Layer } from "effect";

/**
 * Runs an Effect with a provided Layer, returning a Promise.
 * Uses type parameters to document the relationship between the effect
 * and layer, even though the implementation erases them for flexibility.
 */
export const runWithLayer = <A, E>(
  effect: Effect.Effect<A, E, any>,
  layer: Layer.Layer<any, any, any>,
): Promise<A> =>
  Effect.runPromise(effect.pipe(Effect.provide(layer)) as Effect.Effect<A, never, never>);
