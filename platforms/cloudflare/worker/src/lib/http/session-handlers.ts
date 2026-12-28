import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { CurrentUser, type SessionUser } from "@partyround/protocol-auth";
import { Forbidden } from "@partyround/protocol-http";
import { AuthError, renewGuestToken, UserService } from "@partyround/server-auth";
import { AuthConfig, authSecret } from "../runtime/config";
import { toApiError } from "./api-errors";

const redactFor = (requester: SessionUser) => (user: SessionUser) => ({
  ...user,
  email: user.id === requester.id ? user.email : null,
});

export const SessionHandlersLive = HttpApiBuilder.group(PartyRoundApi, "session", (handlers) =>
  Effect.gen(function* () {
    const users = yield* UserService;
    const secret = authSecret(yield* AuthConfig);

    // The Authentication middleware has already verified the token, so the guest is current.
    const renewGuest = Effect.fn("SessionHandlers.renewGuest")(function* () {
      const user = yield* CurrentUser;
      if (!user.isGuest) {
        return yield* new Forbidden({ message: "Only guest sessions can be renewed" });
      }
      return yield* Effect.tryPromise({
        try: () => renewGuestToken(secret, { sub: user.id, name: user.name }),
        catch: (cause) =>
          cause instanceof AuthError ? cause : new AuthError({ message: String(cause) }),
      }).pipe(Effect.catch(toApiError));
    });

    return handlers
      .handle("renewGuestToken", () => renewGuest())
      .handle("currentUser", () => Effect.service(CurrentUser))
      .handle("listUsers", ({ query }) =>
        Effect.gen(function* () {
          const requester = yield* CurrentUser;
          const found = yield* users.getByIds(query.ids ?? []);
          return found.map(redactFor(requester));
        }).pipe(Effect.catch(toApiError)),
      );
  }),
);
