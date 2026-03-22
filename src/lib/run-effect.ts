import { Effect, Layer } from "effect"

/**
 * Run an Effect program with the provided layer from Hono context.
 * Uses `as any` cast to bridge the Hono variable typing gap — the layer
 * is guaranteed to provide all required services at runtime.
 */
export const runWithLayer = <A, E>(
  effect: Effect.Effect<A, E, any>,
  layer: Layer.Layer<any, any, any>,
): Promise<A> =>
  Effect.runPromise(
    effect.pipe(Effect.provide(layer as any)) as Effect.Effect<A, E, never>,
  )
