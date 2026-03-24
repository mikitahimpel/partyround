import { Cause, Effect, Exit, Layer } from "effect";
import type { Context as HonoContext } from "hono";

export const runWithLayer = <A, E>(
  effect: Effect.Effect<A, E, any>,
  layer: Layer.Layer<any, any, any>,
): Promise<A> =>
  Effect.runPromise(effect.pipe(Effect.provide(layer)) as Effect.Effect<A, never, never>);

export const runWithLayerForHono = async <A>(
  c: HonoContext,
  effect: Effect.Effect<A, unknown, any>,
  layer: Layer.Layer<any, any, any>,
): Promise<Response> => {
  const exit = await Effect.runPromiseExit(
    effect.pipe(Effect.provide(layer)) as Effect.Effect<A, unknown, never>,
  );

  if (Exit.isSuccess(exit)) {
    return c.json(exit.value);
  }

  const error = Cause.squash(exit.cause);
  const tag = (error as any)?._tag;
  const message = (error as any)?.message ?? String(error);

  if (tag === "UnauthorizedError" || tag === "AuthError") {
    return c.json({ error: message || "Unauthorized" }, 401);
  }
  if (tag === "RoomNotFoundError") {
    return c.json({ error: "Room not found" }, 404);
  }
  if (tag === "GameNotFoundError") {
    return c.json({ error: "Game not found" }, 404);
  }
  if (tag === "DatabaseError") {
    return c.json({ error: "Database error" }, 500);
  }

  return c.json({ error: "Internal server error" }, 500);
};
