import { Effect, Layer } from "effect"

export const runWithLayer = <A, E>(
  effect: Effect.Effect<A, E, any>,
  layer: Layer.Layer<any, any, any>,
): Promise<A> =>
  Effect.runPromise(
    effect.pipe(Effect.provide(layer as any)) as Effect.Effect<A, E, never>,
  )
