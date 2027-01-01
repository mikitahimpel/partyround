import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { ConnectedAppNotFoundError } from "@partyround/server-auth";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeConnectedApps } from "../../test-support/fakes";
import { owner } from "../../test-support/fixtures";

const claude = {
  clientId: "client-1",
  name: "Claude",
  uri: null,
  icon: null,
  scopes: ["library:read"],
  connectedAt: 1_798_000_000_000,
  lastUsedAt: null,
};

describe("connected apps over HTTP", () => {
  it.effect("lists the signed-in user's apps", () =>
    Effect.gen(function* () {
      const send = makeTestApi({
        connectedApps: fakeConnectedApps({
          list: (userId) => Effect.succeed(userId === owner.id ? [claude] : []),
        }),
      });
      const answer = yield* send({ path: "/connected-apps", userId: owner.id });

      expect(answer).toEqual({ status: 200, body: [claude] });
    }),
  );

  it.effect("answers 404 when revoking an app the user never connected", () =>
    Effect.gen(function* () {
      const send = makeTestApi({
        connectedApps: fakeConnectedApps({
          revoke: (_userId, clientId) => Effect.fail(new ConnectedAppNotFoundError({ clientId })),
        }),
      });
      const answer = yield* send({
        method: "DELETE",
        path: "/connected-apps/client-1",
        userId: owner.id,
      });

      expect(answer.status).toBe(404);
    }),
  );

  it.effect("requires a session", () =>
    Effect.gen(function* () {
      const answer = yield* makeTestApi()({ path: "/connected-apps" });

      expect(answer.status).toBe(401);
    }),
  );
});
