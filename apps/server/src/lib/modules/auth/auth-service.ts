import { Context, Effect, Layer } from "effect";
import { AuthError } from "./auth-errors";
import { AuthAdapter } from "./auth-adapter";
import { createGuestToken, isGuestToken, verifyGuestToken } from "./guest-token";

export type AuthClient = {
  readonly handler: (request: Request) => Promise<Response>;
  readonly getSession: (
    headers: Headers,
  ) => Effect.Effect<
    { user: { id: string; name: string; email: string | null; isGuest: boolean } } | null,
    AuthError
  >;
  readonly createGuestSession: (
    displayName: string,
  ) => Effect.Effect<{ userId: string; token: string }, AuthError>;
};

export class AuthService extends Context.Service<AuthService, AuthClient>()("AuthService") {}

export const makeAuthServiceLive = (secret?: string) =>
  Layer.effect(
    AuthService,
    Effect.gen(function* () {
      const auth = yield* AuthAdapter;

      return {
        handler: (request: Request) => auth.handler(request),

        getSession: (headers: Headers) =>
          Effect.tryPromise({
            try: async () => {
              const authorization = headers.get("authorization");
              const bearerToken = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
              if (bearerToken && isGuestToken(bearerToken)) {
                const guest = await verifyGuestToken(secret, bearerToken);
                if (!guest) return null;
                return {
                  user: {
                    id: guest.sub,
                    name: guest.name,
                    email: null,
                    isGuest: true,
                  },
                };
              }

              const session = await auth.api.getSession({ headers });
              if (!session) return null;
              return {
                user: {
                  id: session.user.id,
                  name: session.user.name,
                  email: session.user.email,
                  isGuest: /^guest-.*@partyround\.local$/i.test(session.user.email),
                },
              };
            },
            catch: (e): AuthError => new AuthError({ message: String(e) }),
          }),

        createGuestSession: (displayName: string) =>
          Effect.tryPromise({
            try: () => createGuestToken(secret, displayName),
            catch: (e): AuthError => new AuthError({ message: String(e) }),
          }),
      };
    }),
  );

export const AuthServiceLive = makeAuthServiceLive();
