import { Context, type Effect } from "effect";
import type { AuthError } from "./auth-errors";

export type AuthSession = {
  user: { id: string; name: string; email: string | null; isGuest: boolean };
};

export type AuthClient = {
  readonly handler: (request: Request) => Promise<Response>;
  readonly getSession: (headers: Headers) => Effect.Effect<AuthSession | null, AuthError>;
  readonly createGuestSession: (
    displayName: string,
  ) => Effect.Effect<{ userId: string; token: string }, AuthError>;
};

export class AuthService extends Context.Service<AuthService, AuthClient>()("AuthService") {}
