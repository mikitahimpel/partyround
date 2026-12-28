import { describe, expect, it, vi } from "@effect/vitest";
import { Effect } from "effect";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeRoomGateway } from "../../test-support/fakes";
import { lobbyRoom, otherUser, owner } from "../../test-support/fixtures";

const ROOM = lobbyRoom.code;

type Registration = {
  readonly displayId: string;
  readonly token: string;
  readonly pairing: { readonly code: string };
};

const register = (send: ReturnType<typeof makeTestApi>) =>
  Effect.map(send({ method: "POST", path: "/displays" }), (answer) => answer.body as Registration);

const pairingOf = (send: ReturnType<typeof makeTestApi>, registration: Registration) =>
  send({
    path: `/displays/${registration.displayId}`,
    headers: { [DISPLAY_TOKEN_HEADER]: registration.token },
  });

describe("display pairing over HTTP", () => {
  it.effect("pairs a display when the room's host types its code", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const registration = yield* register(send);
      const typed = registration.pairing.code.toLowerCase();
      const paired = yield* send({
        method: "POST",
        path: `/rooms/${ROOM}/displays`,
        body: { pairingCode: ` ${typed} ` },
        userId: owner.id,
      });
      expect(paired.status).toBe(200);
      expect(paired.body).toMatchObject({ displayId: registration.displayId });
      const status = yield* pairingOf(send, registration);
      expect(status.body).toEqual({ _tag: "Paired", roomCode: ROOM });
      const listed = yield* send({ path: `/rooms/${ROOM}/displays`, userId: owner.id });
      expect(listed.body).toMatchObject([{ displayId: registration.displayId }]);
    }),
  );

  it.effect("only lets the room's host pair a display", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const registration = yield* register(send);
      const body = { pairingCode: registration.pairing.code };
      const path = `/rooms/${ROOM}/displays`;
      const anonymous = yield* send({ method: "POST", path, body });
      const stranger = yield* send({ method: "POST", path, body, userId: otherUser.id });
      expect(anonymous.status).toBe(401);
      expect(stranger.status).toBe(403);
      expect((yield* pairingOf(send, registration)).body).toMatchObject({ _tag: "Unpaired" });
    }),
  );

  it.effect("answers 404 for an unknown code and for a wrong display token", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const registration = yield* register(send);
      const unknown = yield* send({
        method: "POST",
        path: `/rooms/${ROOM}/displays`,
        body: { pairingCode: "ZZZZZZ" },
        userId: owner.id,
      });
      const forged = yield* pairingOf(send, { ...registration, token: "forged" });
      expect(unknown.status).toBe(404);
      expect(forged.status).toBe(404);
    }),
  );

  it.effect("refuses a code that was already used", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const registration = yield* register(send);
      const pair = send({
        method: "POST",
        path: `/rooms/${ROOM}/displays`,
        body: { pairingCode: registration.pairing.code },
        userId: owner.id,
      });
      yield* pair;
      expect((yield* pair).status).toBe(404);
    }),
  );

  it.effect("revokes a display and closes its socket in the room", () =>
    Effect.gen(function* () {
      const revokeDisplay = vi.fn(() => Effect.void);
      const send = makeTestApi({ gateway: fakeRoomGateway({ revokeDisplay }) });
      const registration = yield* register(send);
      yield* send({
        method: "POST",
        path: `/rooms/${ROOM}/displays`,
        body: { pairingCode: registration.pairing.code },
        userId: owner.id,
      });
      const revoked = yield* send({
        method: "DELETE",
        path: `/rooms/${ROOM}/displays/${registration.displayId}`,
        userId: owner.id,
      });
      expect(revoked.status).toBe(204);
      expect(revokeDisplay).toHaveBeenCalledWith(ROOM, registration.displayId);
      expect((yield* pairingOf(send, registration)).body).toEqual({ _tag: "Revoked" });
    }),
  );
});
