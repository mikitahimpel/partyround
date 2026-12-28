import { Effect, Layer } from "effect";
import { HttpServerRequest } from "effect/http";
import { Authentication, CurrentUser } from "@partyround/protocol-auth";
import { Unauthorized } from "@partyround/protocol-http";
import { AuthService } from "@partyround/server-auth";

const notAuthenticated = new Unauthorized({ message: "Not authenticated" });

export const requestHeaders = HttpServerRequest.HttpServerRequest.useSync(
  (request) => new Headers(request.headers),
);

export const AuthenticationLive = Layer.effect(
  Authentication,
  Effect.gen(function* () {
    const auth = yield* AuthService;

    return Authentication.of((handler) =>
      Effect.gen(function* () {
        const session = yield* auth.getSession(yield* requestHeaders);
        if (!session) return yield* notAuthenticated;
        return yield* Effect.provideService(handler, CurrentUser, session.user);
      }).pipe(Effect.catchTag("AuthError", () => Effect.fail(notAuthenticated))),
    );
  }),
);
