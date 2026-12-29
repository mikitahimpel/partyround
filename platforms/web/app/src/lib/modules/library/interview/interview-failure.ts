import { Cause, Option } from "effect";
import { isApiError } from "@partyround/protocol-http";
import * as m from "$lib/paraglide/messages";

const SECONDS_PER_MINUTE = 60;

export interface InterviewFailure {
  readonly message: string;
  // The AI is off (no model configured): retrying cannot help, writing by hand can.
  readonly unavailable: boolean;
}

const failureOf = (error: unknown): InterviewFailure => {
  if (!isApiError(error)) return { message: m.library_interview_failed(), unavailable: false };
  switch (error._tag) {
    case "RateLimited": {
      const minutes = Math.max(1, Math.ceil(error.retryAfterSeconds / SECONDS_PER_MINUTE));
      return { message: m.library_interview_rate_limited({ minutes }), unavailable: false };
    }
    case "Validation":
      return { message: m.library_interview_unavailable(), unavailable: true };
    default:
      return { message: m.library_interview_failed(), unavailable: false };
  }
};

/** What to tell the host when a turn fails, in their words rather than the server's. */
export const interviewFailure = (cause: Cause.Cause<unknown>): InterviewFailure =>
  Option.match(Cause.findErrorOption(cause), {
    onNone: () => ({ message: m.library_interview_failed(), unavailable: false }),
    onSome: failureOf,
  });
