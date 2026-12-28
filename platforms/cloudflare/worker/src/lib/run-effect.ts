import { Effect, Layer, Scheduler } from "effect";
import { syncScheduler } from "./runtime/sync-scheduler";

export const runWithLayer = <A, E>(
  effect: Effect.Effect<A, E, any>,
  layer: Layer.Layer<any, any, any>,
): Promise<A> =>
  Effect.runPromise(
    effect.pipe(
      Effect.provide(layer),
      Effect.provideService(Scheduler.Scheduler, syncScheduler),
    ) as Effect.Effect<A, never, never>,
  );
