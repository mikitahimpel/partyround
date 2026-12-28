import { Effect } from "effect";
import { AiGenerationError } from "@partyround/server-ai-contract";

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const toAttemptError = (attempt: number) => (error: unknown) =>
  new AiGenerationError({ message: errorMessage(error), attempt });

export const withAttempts = <A, R>(
  maxAttempts: number,
  run: (attempt: number) => Effect.Effect<A, AiGenerationError, R>,
): Effect.Effect<A, AiGenerationError, R> => {
  const attemptFrom = (attempt: number): Effect.Effect<A, AiGenerationError, R> =>
    run(attempt).pipe(
      Effect.catch((error) =>
        attempt >= maxAttempts ? Effect.fail(error) : attemptFrom(attempt + 1),
      ),
    );
  return attemptFrom(1);
};
