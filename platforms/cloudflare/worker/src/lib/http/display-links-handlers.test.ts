import { describe, expect, it, vi } from "@effect/vitest";
import { Effect } from "effect";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";
import { memoryDisplayService } from "@partyround/server-display/testing";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeRoomGateway } from "../../test-support/fakes";
import { guestUser, lobbyRoom, otherUser, owner } from "../../test-support/fixtures";

const ROOM = { code: lobbyRoom.code, name: lobbyRoom.name, mode: lobbyRoom.mode };

type Registration = { readonly displayId: string; readonly token: string };
type Send = ReturnType<typeof makeTestApi>;

const apiWithHost = (gateway = fakeRoomGateway()) =>
  makeTestApi({
    displays: memoryDisplayService(["K7M2QX", "P4RT9Z"], {
      [owner.id]: { name: owner.name, rooms: [ROOM] },
    }),
    gateway,
  });

const asTv = (registration: Registration) => ({ [DISPLAY_TOKEN_HEADER]: registration.token });

const register = (send: Send) =>
  Effect.map(send({ method: "POST", path: "/displays" }), (answer) => answer.body as Registration);

const startLink = (send: Send, tv: Registration) =>
  Effect.map(
    send({ method: "POST", path: `/displays/${tv.displayId}/link`, headers: asTv(tv) }),
    (answer) => answer.body as { readonly code: string },
  );

const pairingOf = (send: Send, tv: Registration) =>
  send({ path: `/displays/${tv.displayId}`, headers: asTv(tv) });

const linkedTv = (send: Send) =>
  Effect.gen(function* () {
    const tv = yield* register(send);
    const { code } = yield* startLink(send, tv);
    const confirmed = yield* send({
      method: "POST",
      path: "/display-links",
      body: { code: code.toLowerCase() },
      userId: owner.id,
    });
    expect(confirmed.status).toBe(200);
    return tv;
  });

describe("linking a TV to an account over HTTP", () => {
  it.effect("links a TV with the code it shows, then offers the host's rooms", () =>
    Effect.gen(function* () {
      const send = apiWithHost();
      const tv = yield* linkedTv(send);
      const pairing = yield* pairingOf(send, tv);
      expect(pairing.body).toEqual({
        _tag: "Linked",
        owner: { name: owner.name },
        rooms: [ROOM],
      });
      const listed = yield* send({ path: "/display-links", userId: owner.id });
      expect(listed.body).toMatchObject([{ displayId: tv.displayId, roomCode: null }]);
    }),
  );

  it.effect("lets the TV choose its host's room with its own token", () =>
    Effect.gen(function* () {
      const send = apiWithHost();
      const tv = yield* linkedTv(send);
      const chosen = yield* send({
        method: "PUT",
        path: `/displays/${tv.displayId}/room`,
        headers: asTv(tv),
        body: { roomCode: ROOM.code },
      });
      expect(chosen.body).toEqual({
        _tag: "Paired",
        roomCode: ROOM.code,
        owner: { name: owner.name },
      });
      const wrongToken = yield* send({
        method: "PUT",
        path: `/displays/${tv.displayId}/room`,
        headers: { [DISPLAY_TOKEN_HEADER]: "not-the-token" },
        body: { roomCode: ROOM.code },
      });
      expect(wrongToken.status).toBe(404);
    }),
  );

  it.effect("refuses a guest, who has no account to link to", () =>
    Effect.gen(function* () {
      const send = apiWithHost();
      const tv = yield* register(send);
      const { code } = yield* startLink(send, tv);
      const refused = yield* send({
        method: "POST",
        path: "/display-links",
        body: { code },
        userId: guestUser.id,
      });
      expect(refused.status).toBe(403);
      const anonymous = yield* send({ method: "POST", path: "/display-links", body: { code } });
      expect(anonymous.status).toBe(401);
    }),
  );

  it.effect("unlinks from the web only for the TV's own host, and closes its room socket", () =>
    Effect.gen(function* () {
      const revokeDisplay = vi.fn();
      const send = apiWithHost(
        fakeRoomGateway({
          revokeDisplay: (code, displayId) => Effect.sync(() => revokeDisplay(code, displayId)),
        }),
      );
      const tv = yield* linkedTv(send);
      yield* send({
        method: "PUT",
        path: `/displays/${tv.displayId}/room`,
        headers: asTv(tv),
        body: { roomCode: ROOM.code },
      });
      const stranger = yield* send({
        method: "DELETE",
        path: `/display-links/${tv.displayId}`,
        userId: otherUser.id,
      });
      expect(stranger.status).toBe(404);
      const unlinked = yield* send({
        method: "DELETE",
        path: `/display-links/${tv.displayId}`,
        userId: owner.id,
      });
      expect(unlinked.status).toBe(204);
      expect(revokeDisplay).toHaveBeenCalledWith(ROOM.code, tv.displayId);
      expect((yield* pairingOf(send, tv)).body).toEqual({ _tag: "Revoked" });
    }),
  );

  it.effect("signs a TV out with its own token", () =>
    Effect.gen(function* () {
      const send = apiWithHost();
      const tv = yield* linkedTv(send);
      const signedOut = yield* send({
        method: "DELETE",
        path: `/displays/${tv.displayId}/link`,
        headers: asTv(tv),
      });
      expect(signedOut.status).toBe(204);
      expect((yield* pairingOf(send, tv)).body).toEqual({ _tag: "Revoked" });
    }),
  );
});
