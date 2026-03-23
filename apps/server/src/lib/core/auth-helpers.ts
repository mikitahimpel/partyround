import { Effect } from "effect";
import { AuthService } from "../modules/auth";
import { UnauthorizedError } from "../modules/auth";

export const requireAuth = (token: string | null | undefined) =>
  Effect.gen(function* () {
    if (!token) return yield* Effect.fail(new UnauthorizedError({ message: "Missing token" }));
    const auth = yield* AuthService;
    const session = yield* auth.getSession(token);
    if (!session) return yield* Effect.fail(new UnauthorizedError({ message: "Invalid session" }));
    return session.user;
  });

export const optionalAuth = (token: string | null | undefined) =>
  Effect.gen(function* () {
    if (!token) return undefined;
    const auth = yield* AuthService;
    const session = yield* auth.getSession(token);
    return session?.user;
  });
