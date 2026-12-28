import { Effect } from "effect";
import { AuthService, UnauthorizedError } from "@partyround/server-auth";

export const requireAuth = (headers: Headers) =>
  Effect.gen(function* () {
    const auth = yield* AuthService;
    const session = yield* auth.getSession(headers);
    if (!session)
      return yield* Effect.fail(new UnauthorizedError({ message: "Not authenticated" }));
    return session.user;
  });

export const optionalAuth = (headers: Headers) =>
  Effect.gen(function* () {
    const auth = yield* AuthService;
    const session = yield* auth.getSession(headers);
    return session?.user;
  });
