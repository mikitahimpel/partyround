import { Effect, Schema } from "effect";

/** A playthrough saw something a real table would not: a refused move, a wrong screen, a hang. */
export class PlaytestFailed extends Schema.TaggedError<PlaytestFailed>()("PlaytestFailed", {
  message: Schema.String,
}) {}

/** Fails the playthrough with `message`. */
export const failWith = (message: string): Effect.Effect<never, PlaytestFailed> =>
  Effect.fail(new PlaytestFailed({ message }));

/** Fails the playthrough with `message` unless `holds`. */
export const check = (holds: boolean, message: string): Effect.Effect<void, PlaytestFailed> =>
  holds ? Effect.void : Effect.fail(new PlaytestFailed({ message }));

const describe = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return String(error.message);
  }
  return String(error);
};

/** Names the step a failure came from, so a red run says what the table was doing. */
export const during =
  (step: string) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, PlaytestFailed, R> =>
    Effect.mapError(effect, (error) =>
      error instanceof PlaytestFailed
        ? error
        : new PlaytestFailed({ message: `${step}: ${describe(error)}` }),
    );
