import { Context, Effect, Layer } from "effect";
import { AuthError } from "./auth-errors";
import { AuthAdapter } from "./auth-adapter";

export interface AuthClient {
  readonly handler: (request: Request) => Promise<Response>;
  readonly getSession: (
    token: string,
  ) => Effect.Effect<
    { user: { id: string; name: string; email: string | null; isGuest: boolean } } | null,
    AuthError
  >;
  readonly createGuestSession: (
    displayName: string,
  ) => Effect.Effect<{ userId: string; sessionToken: string }, AuthError>;
}

export class AuthService extends Context.Tag("AuthService")<AuthService, AuthClient>() {}

export const AuthServiceLive = Layer.effect(
  AuthService,
  Effect.gen(function* () {
    const auth = yield* AuthAdapter;

    return {
      handler: (request: Request) => auth.handler(request),

      getSession: (token: string) =>
        Effect.tryPromise({
          try: async () => {
            const headers = new Headers();
            headers.set("Authorization", `Bearer ${token}`);
            const session = await auth.api.getSession({ headers });
            if (!session) return null;
            return {
              user: {
                id: session.user.id,
                name: session.user.name,
                email: session.user.email,
                isGuest: false,
              },
            };
          },
          catch: (e): AuthError => new AuthError({ message: String(e) }),
        }),

      createGuestSession: (displayName: string) =>
        Effect.tryPromise({
          try: async () => {
            const guestId = crypto.randomUUID();
            const guestEmail = `guest-${guestId}@party-games.local`;
            const guestPassword = crypto.randomUUID();

            const signUpResponse = await auth.api.signUpEmail({
              body: { name: displayName, email: guestEmail, password: guestPassword },
            });

            if (!signUpResponse?.token) {
              throw new Error("Failed to create guest session");
            }

            return {
              userId: signUpResponse.user.id,
              sessionToken: signUpResponse.token,
            };
          },
          catch: (e): AuthError => new AuthError({ message: String(e) }),
        }),
    };
  }),
);
