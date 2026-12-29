import { describe, expect, it } from "@effect/vitest";
import { Effect, Exit } from "effect";
import { TestClock } from "effect/testing";
import { AccountService, RECENT_SIGN_IN_SECONDS } from "@partyround/server-auth";
import {
  accountLayer,
  ageSessions,
  bearer,
  callAuth,
  linkGoogle,
  linkIn,
  makeOutbox,
  providersOf,
  sessionUserId,
  signIn,
  signInWithGoogle,
  signUp,
  SITE,
} from "./account-linking.test-support";

const EMAIL = "sam@example.com";
const PASSWORD = "correct-horse-battery";
const SAM = { sub: "google-sam", email: EMAIL, name: "Sam" };

const failureTag = <A, E extends { readonly _tag: string }>(exit: Exit.Exit<A, E>) =>
  Exit.isFailure(exit) ? exit.cause.reasons.map((reason) => String(reason)).join() : "success";

// The confirmation link from the sign-up email, opened in the inbox's browser.
const confirmAddress = (outbox: ReturnType<typeof makeOutbox>) =>
  Effect.gen(function* () {
    const email = outbox.sent.findLast((sent) => sent.subject.includes("Confirm"));
    expect(email).toBeDefined();
    return yield* callAuth(linkIn(email!));
  });

const resetPassword = (outbox: ReturnType<typeof makeOutbox>, email: string, password: string) =>
  Effect.gen(function* () {
    yield* callAuth("/request-password-reset", {
      body: { email, redirectTo: `${SITE}/login/reset` },
    });
    const reset = outbox.sent.findLast((sent) => sent.subject.includes("password"));
    expect(reset?.to).toBe(email);
    const token = new URL(linkIn(reset!)).pathname.split("/").pop();
    const response = yield* callAuth("/reset-password", { body: { newPassword: password, token } });
    expect(response.status).toBe(200);
  });

describe("account linking", () => {
  it.effect("Google opens the password account once its address is confirmed", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const account = yield* signUp(EMAIL, PASSWORD);
      const confirmed = yield* confirmAddress(outbox);
      expect(confirmed.headers.get("location")).toBe(`${SITE}/login/verified`);

      const google = yield* signInWithGoogle(SAM);

      expect(google.error).toEqual([]);
      expect(google.location.pathname).toBe("/login/google");
      const accountUser = yield* sessionUserId(bearer(account.token!));
      expect(yield* sessionUserId(google.session!)).toBe(accountUser);
      expect(yield* providersOf(google.session!)).toEqual(["google", "password"]);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });

  it.effect("Google is refused for an unconfirmed address and nothing is attached", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const account = yield* signUp(EMAIL, PASSWORD);

      const google = yield* signInWithGoogle(SAM);

      expect(google.error).toEqual(["google", "account_not_linked"]);
      expect(google.session).toBeNull();
      expect(yield* providersOf(bearer(account.token!))).toEqual(["password"]);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });

  it.effect("a signed-in password account links Google from the account screen", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const account = yield* signUp(EMAIL, PASSWORD);
      const session = bearer(account.token!);

      const linked = yield* linkGoogle(session, SAM);

      expect(linked.error).toEqual([]);
      expect(yield* providersOf(session)).toEqual(["google", "password"]);
      const google = yield* signInWithGoogle(SAM);
      expect(yield* sessionUserId(google.session!)).toBe(yield* sessionUserId(session));
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });

  it.effect("a Google account sets a password and then signs in with either", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const google = yield* signInWithGoogle(SAM);
      const account = yield* AccountService;

      yield* account.setPassword(google.session!, PASSWORD);

      expect(yield* providersOf(google.session!)).toEqual(["google", "password"]);
      const password = yield* signIn(EMAIL, PASSWORD);
      expect(password.status).toBe(200);
      expect(yield* sessionUserId(bearer(password.token!))).toBe(
        yield* sessionUserId(google.session!),
      );
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });
});

describe("unlinking", () => {
  it.effect("keeps the last way to sign in", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const created = yield* signUp(EMAIL, PASSWORD);
      const session = bearer(created.token!);
      yield* linkGoogle(session, SAM);
      const account = yield* AccountService;
      const methods = (yield* account.signIn(session)).methods;
      const google = methods.find((method) => method.provider === "google")!;
      const password = methods.find((method) => method.provider === "password")!;

      yield* account.unlink(session, google.id);
      const last = yield* Effect.exit(account.unlink(session, password.id));

      expect(failureTag(last)).toContain("LastSignInMethodError");
      expect(yield* providersOf(session)).toEqual(["password"]);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });

  it.effect("asks for a recent sign-in", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const created = yield* signUp(EMAIL, PASSWORD);
      const session = bearer(created.token!);
      yield* linkGoogle(session, SAM);
      const account = yield* AccountService;
      const google = (yield* account.signIn(session)).methods.find(
        (method) => method.provider === "google",
      )!;

      yield* TestClock.setTime(Date.now() + (RECENT_SIGN_IN_SECONDS + 60) * 1000);
      const stale = yield* Effect.exit(account.unlink(session, google.id));
      const password = yield* Effect.exit(account.setPassword(session, "another-password"));

      expect(failureTag(stale)).toContain("RecentSignInRequiredError");
      expect(failureTag(password)).toContain("RecentSignInRequiredError");
      expect(yield* providersOf(session)).toEqual(["google", "password"]);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });
});

describe("linking Google", () => {
  it.effect("asks a bearer session for a recent sign-in", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const created = yield* signUp(EMAIL, PASSWORD);
      const session = bearer(created.token!);
      yield* ageSessions(RECENT_SIGN_IN_SECONDS + 60);

      const linked = yield* linkGoogle(session, SAM);

      expect(linked.status).toBe(403);
      expect(yield* providersOf(session)).toEqual(["password"]);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });
});

describe("someone else's address", () => {
  const ATTACKER_PASSWORD = "attacker-knows-this";

  it.effect("a password account made with it does not let Google in", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const attacker = yield* signUp(EMAIL, ATTACKER_PASSWORD, "Not Sam");

      const google = yield* signInWithGoogle(SAM);

      expect(google.error).toContain("account_not_linked");
      expect(google.session).toBeNull();
      expect(yield* providersOf(bearer(attacker.token!))).toEqual(["password"]);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });

  it.effect("the owner takes it back by email, and the squatter loses it", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const attacker = yield* signUp(EMAIL, ATTACKER_PASSWORD, "Not Sam");

      yield* resetPassword(outbox, EMAIL, PASSWORD);

      expect(yield* sessionUserId(bearer(attacker.token!))).toBeNull();
      expect((yield* signIn(EMAIL, ATTACKER_PASSWORD)).status).toBe(401);
      const google = yield* signInWithGoogle(SAM);
      expect(google.error).toEqual([]);
      expect(yield* providersOf(google.session!)).toEqual(["google", "password"]);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });

  it.effect("cannot be registered with a password once a Google account has it", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      yield* signInWithGoogle(SAM);

      const attacker = yield* signUp(EMAIL, ATTACKER_PASSWORD, "Not Sam");
      const guess = yield* signIn(EMAIL, ATTACKER_PASSWORD);

      expect(attacker.token).toBeUndefined();
      expect(guess.status).toBe(401);
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });

  it.effect("cannot be attached through a Google account with another address", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      const attacker = yield* signUp("mallory@example.com", ATTACKER_PASSWORD, "Mallory");
      const session = bearer(attacker.token!);

      const linked = yield* linkGoogle(session, SAM);

      expect(linked.error).toEqual(["email_does_not_match"]);
      expect(yield* providersOf(session)).toEqual(["password"]);
      const google = yield* signInWithGoogle(SAM);
      expect(yield* sessionUserId(google.session!)).not.toBe(yield* sessionUserId(session));
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });
});

describe("account email", () => {
  it.effect("goes out in the language of the page that asked", () => {
    const outbox = makeOutbox();
    return Effect.gen(function* () {
      yield* signUp(EMAIL, PASSWORD);
      yield* callAuth("/request-password-reset", {
        body: { email: EMAIL, redirectTo: `${SITE}/ru/login/reset` },
        headers: { cookie: "PARAGLIDE_LOCALE=ru" },
      });

      const [confirm, reset] = outbox.sent;
      expect(confirm?.subject).toBe("Confirm your PartyRound address");
      expect(reset?.subject).toBe("Новый пароль для PartyRound");
    }).pipe(Effect.provide(accountLayer(outbox.layer)));
  });
});
