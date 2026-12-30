import { Effect, Layer, Option } from "effect";
import {
  AccountStore,
  AuthError,
  EmailUnavailableError,
  PasswordAlreadySetError,
} from "@partyround/server-auth";
import { AuthAdapter } from "./auth-adapter";

// Guests sit in the user table with a placeholder address; they have no sign-in methods.
const GUEST_EMAIL = /^guest-.*@partyround\.local$/i;
const PASSWORD_ALREADY_SET = "PASSWORD_ALREADY_SET";

const codeOf = (cause: unknown): string | undefined => {
  if (!cause || typeof cause !== "object" || !("body" in cause)) return undefined;
  const body = (cause as { body?: { code?: unknown } }).body;
  return typeof body?.code === "string" ? body.code : undefined;
};

const toAuthError = (cause: unknown) =>
  new AuthError({ message: codeOf(cause) ?? (cause instanceof Error ? cause.message : "") });

/** The account's sign-in methods through better-auth, always acting for the caller's session. */
export const AccountStoreLive = Layer.effect(
  AccountStore,
  Effect.gen(function* () {
    const auth = yield* AuthAdapter;

    const session = Effect.fn("AccountStore.session")(function* (headers: Headers) {
      const found = yield* Effect.tryPromise({
        try: () => auth.api.getSession({ headers }),
        catch: toAuthError,
      });
      if (!found || GUEST_EMAIL.test(found.user.email)) return Option.none();
      return Option.some({
        userId: found.user.id,
        email: found.user.email,
        emailVerified: found.user.emailVerified,
        signedInAt: new Date(found.session.createdAt),
      });
    });

    const listAccounts = Effect.fn("AccountStore.listAccounts")(function* (headers: Headers) {
      const accounts = yield* Effect.tryPromise({
        try: () => auth.api.listUserAccounts({ headers }),
        catch: toAuthError,
      });
      return accounts.map(({ id, providerId }) => ({ id, providerId }));
    });

    const setPassword = Effect.fn("AccountStore.setPassword")(function* (
      headers: Headers,
      password: string,
    ) {
      yield* Effect.tryPromise({
        try: () => auth.api.setPassword({ headers, body: { newPassword: password } }),
        catch: (cause) =>
          codeOf(cause) === PASSWORD_ALREADY_SET
            ? new PasswordAlreadySetError({ message: "This account has a password" })
            : toAuthError(cause),
      });
    });

    const unlink = Effect.fn("AccountStore.unlink")(function* (headers: Headers, id: string) {
      yield* Effect.tryPromise({
        try: () => auth.api.unlinkAccount({ headers, body: { accountId: id } }),
        catch: toAuthError,
      });
    });

    const sendVerificationEmail = Effect.fn("AccountStore.sendVerificationEmail")(function* (
      headers: Headers,
      email: string,
    ) {
      if (!auth.emailAvailable) {
        return yield* new EmailUnavailableError({ message: "Email is not set up" });
      }
      yield* Effect.tryPromise({
        try: () => auth.api.sendVerificationEmail({ headers, body: { email } }),
        catch: toAuthError,
      });
    });

    return AccountStore.of({
      features: { google: auth.googleAvailable, email: auth.emailAvailable },
      session,
      listAccounts,
      setPassword,
      unlink,
      sendVerificationEmail,
    });
  }),
);
