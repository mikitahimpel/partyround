import { Cause, Option } from "effect";
import { AsyncResult } from "effect/reactivity";
import { isApiError } from "@partyround/protocol-http";

const hasMessage = (error: unknown): error is { readonly message: string } =>
  typeof error === "object" &&
  error !== null &&
  "message" in error &&
  typeof error.message === "string" &&
  error.message.length > 0;

export const errorMessage = (error: unknown, fallback: string): string => {
  if (isApiError(error)) return error.message;
  return hasMessage(error) ? error.message : fallback;
};

export const causeMessage = (cause: Cause.Cause<unknown>, fallback: string): string =>
  Option.match(Cause.findErrorOption(cause), {
    onNone: () => fallback,
    onSome: (error) => errorMessage(error, fallback),
  });

export const resultError = <A, E>(
  result: AsyncResult.AsyncResult<A, E>,
  fallback: string,
): string | null => (AsyncResult.isFailure(result) ? causeMessage(result.cause, fallback) : null);
