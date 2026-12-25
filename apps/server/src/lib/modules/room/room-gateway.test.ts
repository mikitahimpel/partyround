import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { fakeRoomNamespace } from "../../../test-support/room-namespace";
import { emptyRoomState } from "../../../test-support/fixtures";
import { Admission, RoomGateway } from "./room-gateway";

const run = <A, E>(
  answer: (request: Request) => Response,
  use: (gateway: RoomGateway["Service"]) => Effect.Effect<A, E>,
) => {
  const room = fakeRoomNamespace(answer);
  return {
    room,
    effect: RoomGateway.use(use).pipe(
      Effect.provide(RoomGateway.layer),
      Effect.provide(room.layer),
    ),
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

describe("RoomGateway.state", () => {
  it.effect("forwards credentials and decodes the snapshot", () => {
    const { room, effect } = run(
      () => Response.json(emptyRoomState),
      (gateway) => gateway.state("ABC123", new Headers({ authorization: "Bearer t" })),
    );
    return Effect.gen(function* () {
      expect(yield* effect).toEqual(emptyRoomState);
      expect(room.roomFetch.mock.calls[0]![0].headers.get("authorization")).toBe("Bearer t");
    });
  });

  it.effect("turns the room's refusals into domain errors", () =>
    Effect.gen(function* () {
      const tags = yield* Effect.forEach([401, 403, 404, 502], (status) =>
        Effect.flip(
          run(
            () => new Response(null, { status }),
            (gateway) => gateway.state("ABC123", new Headers()),
          ).effect,
        ).pipe(Effect.map((error) => error._tag)),
      );
      expect(tags).toEqual([
        "UnauthorizedError",
        "RoomAccessDeniedError",
        "RoomNotFoundError",
        "RoomGatewayError",
      ]);
    }),
  );
});
