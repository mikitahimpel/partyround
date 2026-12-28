import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { fakeRoomNamespace } from "../../../test-support/room-namespace";
import { Admission, RoomGateway } from "@partyround/server-room-contract";
import { RoomGatewayLive, toAdmission } from "./room-gateway";

const run = <A, E>(
  answer: (request: Request) => Response,
  use: (gateway: RoomGateway["Service"]) => Effect.Effect<A, E>,
) => {
  const room = fakeRoomNamespace(answer);
  return {
    room,
    effect: RoomGateway.use(use).pipe(Effect.provide(RoomGatewayLive), Effect.provide(room.layer)),
  };
};

describe("RoomGateway.admission", () => {
  it.effect("asks the room's Durable Object and reads its answer", () => {
    const { room, effect } = run(
      () => Response.json({ allowed: false, code: "ROOM_FULL" }, { status: 409 }),
      (gateway) => gateway.admission("ABC123"),
    );
    return Effect.gen(function* () {
      const admission = yield* effect;
      expect(admission).toEqual(Admission.RoomFull());
      expect(room.idFromName).toHaveBeenCalledWith("ABC123");
      expect(new URL(room.roomFetch.mock.calls[0]![0].url).pathname).toBe(
        "/ws/room/ABC123/admission",
      );
    });
  });

  it.effect("fails when the room answers unexpectedly", () => {
    const { effect } = run(
      () => new Response("boom", { status: 500 }),
      (gateway) => gateway.admission("ABC123"),
    );
    return Effect.gen(function* () {
      const error = yield* Effect.flip(effect);
      expect(error._tag).toBe("RoomGatewayError");
    });
  });
});

describe("RoomGateway.revokeDisplay", () => {
  it.effect("tells the room's Durable Object to drop the display", () => {
    const { room, effect } = run(
      () => new Response(null, { status: 204 }),
      (gateway) => gateway.revokeDisplay("ABC123", "display-1"),
    );
    return Effect.gen(function* () {
      yield* effect;
      const request = room.roomFetch.mock.calls[0]![0];
      expect(room.idFromName).toHaveBeenCalledWith("ABC123");
      expect(request.method).toBe("POST");
      expect(new URL(request.url).pathname).toBe("/internal/displays/display-1/revoke");
    });
  });

  it.effect("fails when the room does not confirm", () => {
    const { effect } = run(
      () => new Response("boom", { status: 500 }),
      (gateway) => gateway.revokeDisplay("ABC123", "display-1"),
    );
    return Effect.gen(function* () {
      const error = yield* Effect.flip(effect);
      expect(error._tag).toBe("RoomGatewayError");
    });
  });
});

describe("the room's admission answer", () => {
  it("tells a running game apart from a full or closed room", () => {
    expect(toAdmission({ allowed: true })).toEqual(Admission.Admitted());
    expect(toAdmission({ allowed: false, code: "ROOM_FULL" })).toEqual(Admission.RoomFull());
    expect(toAdmission({ allowed: false, code: "GAME_NOT_WAITING" })).toEqual(
      Admission.GameInProgress(),
    );
    expect(toAdmission({ allowed: false, code: "ROOM_NOT_ACCEPTING_PLAYERS" })).toEqual(
      Admission.Closed(),
    );
  });
});
