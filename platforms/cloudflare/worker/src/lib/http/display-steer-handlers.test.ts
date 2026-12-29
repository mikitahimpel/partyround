import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import type { HostStep } from "@partyround/game-sdk";
import { DISPLAY_TOKEN_HEADER } from "@partyround/protocol-display";
import { memoryDisplayService } from "@partyround/server-display/testing";
import { RoomStepMalformedError, RoomStepRefusedError } from "@partyround/server-room-contract";
import { makeTestApi } from "../../test-support/api-harness";
import { fakeRoomGateway } from "../../test-support/fakes";
import { lobbyRoom, otherUser, owner } from "../../test-support/fixtures";

const ROOM = { code: lobbyRoom.code, name: lobbyRoom.name, mode: lobbyRoom.mode };
const PAIRING_CODE = "K7M2QX";
const START = { _tag: "Room", command: { _tag: "Start" } } as const;
const NEXT_ROUND = { _tag: "Game", action: { _tag: "NextRound" } } as const;

type Registration = { readonly displayId: string; readonly token: string };
type Send = ReturnType<typeof makeTestApi>;
type Steered = { readonly code: string; readonly hostId: string; readonly step: unknown };

// A room gateway that records every step it is asked to take, or refuses them all.
const recordingGateway = (refuse?: RoomStepRefusedError | RoomStepMalformedError) => {
  const steered: Array<Steered> = [];
  const gateway = fakeRoomGateway({
    steer: (code: string, hostId: string, step: HostStep<unknown>) => {
      steered.push({ code, hostId, step });
      return refuse === undefined ? Effect.void : Effect.fail(refuse);
    },
  });
  return { gateway, steered };
};

const apiWith = (gateway: ReturnType<typeof fakeRoomGateway>) =>
  makeTestApi({
    displays: memoryDisplayService([PAIRING_CODE, "P4RT9Z"], {
      [owner.id]: { name: owner.name, rooms: [ROOM] },
      [otherUser.id]: { name: otherUser.name, rooms: [] },
    }),
    gateway,
  });

const asTv = (tv: Registration) => ({ [DISPLAY_TOKEN_HEADER]: tv.token });

const register = (send: Send) =>
  Effect.map(send({ method: "POST", path: "/displays" }), (answer) => answer.body as Registration);

// A TV linked to `userId` that chose the owner's room on screen.
const linkedTv = (send: Send, userId: string) =>
  Effect.gen(function* () {
    const tv = yield* register(send);
    const link = yield* send({
      method: "POST",
      path: `/displays/${tv.displayId}/link`,
      headers: asTv(tv),
    });
    const { code } = link.body as { readonly code: string };
    yield* send({ method: "POST", path: "/display-links", body: { code }, userId });
    yield* send({
      method: "PUT",
      path: `/displays/${tv.displayId}/room`,
      headers: asTv(tv),
      body: { roomCode: ROOM.code },
    });
    return tv;
  });

// A TV the host paired to the room with the code it showed, without signing it in.
const guestTv = (send: Send) =>
  Effect.gen(function* () {
    const tv = yield* register(send);
    const paired = yield* send({
      method: "POST",
      path: `/rooms/${ROOM.code}/displays`,
      body: { pairingCode: PAIRING_CODE },
      userId: owner.id,
    });
    expect(paired.status).toBe(200);
    return tv;
  });

const steer = (send: Send, tv: Registration, step: unknown, token = tv.token) =>
  send({
    method: "POST",
    path: `/displays/${tv.displayId}/host`,
    headers: { [DISPLAY_TOKEN_HEADER]: token },
    body: { roomCode: ROOM.code, step },
  });

describe("steering a room from a TV over HTTP", () => {
  it.effect("takes the step as the room owner when the TV is linked to them", () =>
    Effect.gen(function* () {
      const { gateway, steered } = recordingGateway();
      const send = apiWith(gateway);
      const tv = yield* linkedTv(send, owner.id);
      const started = yield* steer(send, tv, START);
      const next = yield* steer(send, tv, NEXT_ROUND);
      expect([started.status, next.status]).toEqual([204, 204]);
      expect(steered).toEqual([
        { code: ROOM.code, hostId: owner.id, step: START },
        { code: ROOM.code, hostId: owner.id, step: NEXT_ROUND },
      ]);
    }),
  );

  it.effect("refuses a guest TV paired with a code, and never reaches the room", () =>
    Effect.gen(function* () {
      const { gateway, steered } = recordingGateway();
      const send = apiWith(gateway);
      const tv = yield* guestTv(send);
      const refused = yield* steer(send, tv, START);
      expect(refused.status).toBe(403);
      expect(refused.body).toMatchObject({ _tag: "TvNotHost", reason: "NotLinked" });
      expect(steered).toEqual([]);
    }),
  );

  it.effect("refuses a TV linked to another account", () =>
    Effect.gen(function* () {
      const { gateway, steered } = recordingGateway();
      const send = apiWith(gateway);
      const tv = yield* linkedTv(send, otherUser.id);
      const refused = yield* steer(send, tv, START);
      expect(refused.status).toBe(403);
      expect(refused.body).toMatchObject({ _tag: "TvNotHost" });
      expect(steered).toEqual([]);
    }),
  );

  it.effect("refuses a forged token", () =>
    Effect.gen(function* () {
      const { gateway, steered } = recordingGateway();
      const send = apiWith(gateway);
      const tv = yield* linkedTv(send, owner.id);
      const refused = yield* steer(send, tv, START, "not-the-token");
      expect(refused.status).toBe(403);
      expect(steered).toEqual([]);
    }),
  );

  it.effect("answers a step the room cannot read with 400, not a refusal", () =>
    Effect.gen(function* () {
      const { gateway } = recordingGateway(new RoomStepMalformedError({ message: "bad action" }));
      const send = apiWith(gateway);
      const tv = yield* linkedTv(send, owner.id);
      const answer = yield* steer(send, tv, NEXT_ROUND);
      expect(answer.status).toBe(400);
      expect(answer.body).toMatchObject({ _tag: "Validation" });
    }),
  );

  it.effect("passes on the room's refusal as a conflict with its reason", () =>
    Effect.gen(function* () {
      const refusal = new RoomStepRefusedError({
        reason: "PlayersNotReady",
        message: "Not every player is ready",
      });
      const { gateway } = recordingGateway(refusal);
      const send = apiWith(gateway);
      const tv = yield* linkedTv(send, owner.id);
      const refused = yield* steer(send, tv, START);
      expect(refused.status).toBe(409);
      expect(refused.body).toMatchObject({ _tag: "StepRefused", reason: "PlayersNotReady" });
    }),
  );

  it.effect("rejects readiness, which stays each player's own", () =>
    Effect.gen(function* () {
      const { gateway, steered } = recordingGateway();
      const send = apiWith(gateway);
      const tv = yield* linkedTv(send, owner.id);
      const refused = yield* steer(send, tv, { _tag: "Room", command: { _tag: "Ready" } });
      expect(refused.status).toBe(400);
      expect(steered).toEqual([]);
    }),
  );
});
