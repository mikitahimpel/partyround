import { Cause, Option } from "effect";
import { AsyncResult } from "effect/reactivity";

/** What became of a request to link a TV, as the link page tells it. */
export type LinkOutcome = "idle" | "linked" | "codeGone" | "guest" | "failed";

const tagOf = (error: unknown): string | null =>
  typeof error === "object" && error !== null && "_tag" in error && typeof error._tag === "string"
    ? error._tag
    : null;

// The API answers 404 for a code nobody is showing (expired or used) and 403 for a guest.
const failureOutcome = (cause: Cause.Cause<unknown>): LinkOutcome => {
  const tag = Option.match(Cause.findErrorOption(cause), {
    onNone: () => null,
    onSome: tagOf,
  });
  if (tag === "NotFound") return "codeGone";
  if (tag === "Forbidden") return "guest";
  return "failed";
};

export const linkOutcomeOf = <A, E>(result: AsyncResult.AsyncResult<A, E>): LinkOutcome => {
  if (AsyncResult.isSuccess(result)) return "linked";
  if (AsyncResult.isFailure(result)) return failureOutcome(result.cause);
  return "idle";
};
