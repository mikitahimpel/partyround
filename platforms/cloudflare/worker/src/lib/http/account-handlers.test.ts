import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import {
  LastSignInMethodError,
  PasswordAlreadySetError,
  RecentSignInRequiredError,
} from "@partyround/server-auth";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeAccountService } from "../../test-support/fakes";
import { guestUser, owner } from "../../test-support/fixtures";

const tagOf = (body: unknown) => (body as { _tag?: string })._tag;

describe("account over HTTP", () => {
  it.effect("shows the signed-in user's sign-in methods", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({ path: "/account/sign-in", userId: owner.id });

      expect(answer.status).toBe(200);
      expect(answer.body).toMatchObject({ methods: [{ provider: "password" }] });
    }),
  );

  it.effect("refuses guests", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({ path: "/account/sign-in", userId: guestUser.id });

      expect(answer.status).toBe(403);
    }),
  );

  it.effect("tells a stale session to sign in again", () =>
    Effect.gen(function* () {
      const send = makeTestApi({
        account: fakeAccountService({
          unlink: () => Effect.fail(new RecentSignInRequiredError({ message: "Sign in again" })),
        }),
      });
      const answer = yield* send({
        method: "DELETE",
        path: "/account/sign-in/account-google",
        userId: owner.id,
      });

      expect(answer.status).toBe(403);
      expect(tagOf(answer.body)).toBe("RecentSignInRequired");
    }),
  );

  it.effect("answers Conflict for the last method and for a second password", () =>
    Effect.gen(function* () {
      const send = makeTestApi({
        account: fakeAccountService({
          unlink: () => Effect.fail(new LastSignInMethodError({ message: "Keep one" })),
          setPassword: () => Effect.fail(new PasswordAlreadySetError({ message: "Has one" })),
        }),
      });
      const unlink = yield* send({
        method: "DELETE",
        path: "/account/sign-in/account-password",
        userId: owner.id,
      });
      const password = yield* send({
        method: "POST",
        path: "/account/password",
        body: { password: "long-enough-password" },
        userId: owner.id,
      });

      expect(unlink.status).toBe(409);
      expect(password.status).toBe(409);
    }),
  );

  it.effect("rejects a password shorter than eight characters", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const answer = yield* send({
        method: "POST",
        path: "/account/password",
        body: { password: "short" },
        userId: owner.id,
      });

      expect(answer.status).toBe(400);
    }),
  );
});
