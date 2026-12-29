import { Clock, Context, Effect, Layer, Option } from "effect";
import type { AccountSignIn } from "@partyround/protocol-auth";
import { UnauthorizedError } from "../auth-errors";
import {
  EmailAlreadyVerifiedError,
  EmailUnavailableError,
  LastSignInMethodError,
  RecentSignInRequiredError,
  SignInMethodNotFoundError,
  PasswordAlreadySetError,
} from "./account-errors";
import { AccountStore, type AccountSession } from "./account-store";
import { isRecentSignIn, recentSignInEndsAt, signInMethodsOf } from "./sign-in-methods";

export class AccountService extends Context.Service<AccountService>()("AccountService", {
  make: Effect.gen(function* () {
    const store = yield* AccountStore;

    const currentSession = Effect.fn("AccountService.currentSession")(function* (headers: Headers) {
      const session = yield* store.session(headers);
      if (Option.isNone(session)) {
        return yield* new UnauthorizedError({ message: "Not signed in" });
      }
      return session.value;
    });

    const requireRecentSignIn = Effect.fn("AccountService.requireRecentSignIn")(function* (
      session: AccountSession,
    ) {
      const now = yield* Clock.currentTimeMillis;
      if (!isRecentSignIn(session.signedInAt, now)) {
        return yield* new RecentSignInRequiredError({ message: "Sign in again to change this" });
      }
    });

    const methodsOf = (headers: Headers) =>
      Effect.map(store.listAccounts(headers), signInMethodsOf);

    const signIn = Effect.fn("AccountService.signIn")(function* (headers: Headers) {
      const session = yield* currentSession(headers);
      const methods = yield* methodsOf(headers);
      return {
        email: session.email,
        emailVerified: session.emailVerified,
        methods,
        recentSignInEndsAt: recentSignInEndsAt(session.signedInAt),
        googleAvailable: store.features.google,
        emailAvailable: store.features.email,
      } satisfies AccountSignIn;
    });

    const setPassword = Effect.fn("AccountService.setPassword")(function* (
      headers: Headers,
      password: string,
    ) {
      const session = yield* currentSession(headers);
      yield* requireRecentSignIn(session);
      const methods = yield* methodsOf(headers);
      if (methods.some((method) => method.provider === "password")) {
        return yield* new PasswordAlreadySetError({ message: "This account has a password" });
      }
      yield* store.setPassword(headers, password);
    });

    const unlink = Effect.fn("AccountService.unlink")(function* (
      headers: Headers,
      methodId: string,
    ) {
      const session = yield* currentSession(headers);
      yield* requireRecentSignIn(session);
      const methods = yield* methodsOf(headers);
      const method = methods.find((candidate) => candidate.id === methodId);
      if (!method) return yield* new SignInMethodNotFoundError({ methodId });
      if (methods.length <= 1) {
        return yield* new LastSignInMethodError({
          message: "Keep at least one way to sign in",
        });
      }
      yield* store.unlink(headers, method.id);
    });

    const sendVerification = Effect.fn("AccountService.sendVerification")(function* (
      headers: Headers,
    ) {
      const session = yield* currentSession(headers);
      if (session.emailVerified) {
        return yield* new EmailAlreadyVerifiedError({ message: "This address is confirmed" });
      }
      if (!store.features.email) {
        return yield* new EmailUnavailableError({ message: "Email is not set up" });
      }
      yield* store.sendVerificationEmail(headers, session.email);
    });

    return { signIn, setPassword, unlink, sendVerification };
  }),
}) {
  static readonly layer = Layer.effect(AccountService, AccountService.make);
}
