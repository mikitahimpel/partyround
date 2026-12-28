import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { makeTestApi } from "../../test-support/api-harness";
import { guestUser, otherUser, owner } from "../../test-support/fixtures";

describe("GET /users/me", () => {
  it.effect("returns the signed-in user", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ path: "/users/me", userId: owner.id });
      expect(answer).toEqual({ status: 200, body: owner });
    }),
  );

  it.effect("answers 401 without a session", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ path: "/users/me" });
      expect(answer.status).toBe(401);
    }),
  );
});

describe("GET /users", () => {
  it.effect("redacts emails of users other than the requester", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const path = `/users?ids=${owner.id},${otherUser.id},${guestUser.id}`;
      const answer = yield* send({ path, userId: owner.id });
      expect(answer.body).toEqual([owner, { ...otherUser, email: null }, guestUser]);
    }),
  );

  it.effect("returns nothing without ids", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ path: "/users", userId: owner.id });
      expect(answer.body).toEqual([]);
    }),
  );

  it.effect("rejects an anonymous lookup", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ path: `/users?ids=${owner.id}` });
      expect(answer.status).toBe(401);
    }),
  );
});
