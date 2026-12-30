import { Context, type Effect, type Option } from "effect";
import type { AuthError } from "../auth-errors";
import type { EmailUnavailableError, PasswordAlreadySetError } from "./account-errors";
import type { LinkedAccount } from "./sign-in-methods";

/** The signed-in account behind a request, as the auth library keeps it. */
export type AccountSession = {
  readonly userId: string;
  readonly email: string;
  readonly emailVerified: boolean;
  /** When this session was created by signing in; refreshing it keeps the date. */
  readonly signedInAt: Date;
};

/** Which sign-in features this deployment has configured. */
export type AccountFeatures = {
  readonly google: boolean;
  readonly email: boolean;
};

/**
 * The account's sign-in methods as the auth library stores them. Every call acts for the
 * session in `headers`, so one user can never touch another user's methods.
 */
export type AccountStoreShape = {
  readonly features: AccountFeatures;
  readonly session: (headers: Headers) => Effect.Effect<Option.Option<AccountSession>, AuthError>;
  readonly listAccounts: (
    headers: Headers,
  ) => Effect.Effect<ReadonlyArray<LinkedAccount>, AuthError>;
  readonly setPassword: (
    headers: Headers,
    password: string,
  ) => Effect.Effect<void, AuthError | PasswordAlreadySetError>;
  readonly unlink: (headers: Headers, accountId: string) => Effect.Effect<void, AuthError>;
  readonly sendVerificationEmail: (
    headers: Headers,
    email: string,
  ) => Effect.Effect<void, AuthError | EmailUnavailableError>;
};

export class AccountStore extends Context.Service<AccountStore, AccountStoreShape>()(
  "AccountStore",
) {}
