import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { verifyGuestToken } from "@partyround/server-auth";
import { makeTestApi } from "../../test-support/api-harness";
import { GUEST_TOKEN_SECRET } from "../../test-support/fakes";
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

const RENEW = { method: "POST", path: "/session/guest-token" } as const;
const DAY_SECONDS = 24 * 60 * 60;

describe("POST /session/guest-token", () => {
  it.effect("gives a guest the same id with a fresh 24 h token", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const before = Math.floor(Date.now() / 1000);

      const answer = yield* send({ ...RENEW, userId: guestUser.id });

      expect(answer.status).toBe(200);
      const renewed = answer.body as { userId: string; token: string };
      expect(renewed.userId).toBe(guestUser.id);
      const payload = yield* Effect.promise(() =>
        verifyGuestToken(GUEST_TOKEN_SECRET, renewed.token),
      );
      expect(payload).toMatchObject({ sub: guestUser.id, name: guestUser.name });
      expect(payload!.exp).toBeGreaterThanOrEqual(before + DAY_SECONDS);
    }),
  );

  it.effect("is for guests only", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      expect((yield* send({ ...RENEW, userId: owner.id })).status).toBe(403);
      expect((yield* send(RENEW)).status).toBe(401);
    }),
  );
});
