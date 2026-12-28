import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { DisplayService } from "@partyround/server-display";
import { memoryDisplayService } from "@partyround/server-display/testing";
import { lobbyRoom, owner } from "../../test-support/fixtures";
import { recordHostArrival } from "./host-arrival";

const ROOM = { code: lobbyRoom.code, name: lobbyRoom.name, mode: lobbyRoom.mode };

const service = () =>
  memoryDisplayService(["K7M2QX", "P4RT9Z"], { [owner.id]: { name: owner.name, rooms: [ROOM] } });

// A TV linked to the room's creator.
const linkedTv = Effect.gen(function* () {
  const displays = yield* DisplayService;
  const tv = yield* displays.register();
  const { code } = yield* displays.startLink(tv.displayId, tv.token);
  yield* displays.confirmLink(owner.id, code);
  return tv;
});

describe("recordHostArrival", () => {
  it.effect("moves the creator's TVs to the room the creator connected to", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* recordHostArrival(lobbyRoom, owner.id);
      expect(yield* displays.pairing(tv.displayId, tv.token)).toMatchObject({
        _tag: "Paired",
        roomCode: lobbyRoom.code,
      });
    }).pipe(Effect.provide(service())),
  );

  it.effect("leaves them where they are when a player, or the creator as a guest, connects", () =>
    Effect.gen(function* () {
      const displays = yield* DisplayService;
      const tv = yield* linkedTv;
      yield* recordHostArrival(lobbyRoom, "guest-from-join");
      expect(yield* displays.pairing(tv.displayId, tv.token)).toMatchObject({ _tag: "Linked" });
    }).pipe(Effect.provide(service())),
  );
});
