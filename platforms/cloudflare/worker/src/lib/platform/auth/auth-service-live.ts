import { Effect, Layer } from "effect";
import {
  AuthError,
  AuthService,
  createGuestToken,
  isGuestToken,
  verifyGuestToken,
  type AuthSession,
} from "@partyround/server-auth";
import { AuthConfig, authSecret } from "../../runtime/config";
import { AuthAdapter } from "./auth-adapter";

const GUEST_EMAIL = /^guest-.*@partyround\.local$/i;

export const AuthServiceLive = Layer.effect(
  AuthService,
  Effect.gen(function* () {
    const auth = yield* AuthAdapter;
    const secret = authSecret(yield* AuthConfig);

    const toAuthError = (cause: unknown) => new AuthError({ message: String(cause) });

    const readSession = async (headers: Headers): Promise<AuthSession | null> => {
      const authorization = headers.get("authorization");
      const bearerToken = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
      if (bearerToken && isGuestToken(bearerToken)) {
        const guest = await verifyGuestToken(secret, bearerToken);
        if (!guest) return null;
        return { user: { id: guest.sub, name: guest.name, email: null, isGuest: true } };
      }

      const session = await auth.api.getSession({ headers });
      if (!session) return null;
      return {
        user: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          isGuest: GUEST_EMAIL.test(session.user.email),
        },
      };
    };

    const getSession = Effect.fn("AuthService.getSession")(function* (headers: Headers) {
      return yield* Effect.tryPromise({ try: () => readSession(headers), catch: toAuthError });
    });

    const createGuestSession = Effect.fn("AuthService.createGuestSession")(function* (
      displayName: string,
    ) {
      return yield* Effect.tryPromise({
        try: () => createGuestToken(secret, displayName),
        catch: toAuthError,
      });
    });

    return AuthService.of({
      handler: (request: Request) => auth.handler(request),
      getSession,
      createGuestSession,
    });
  }),
);
