import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { START_COUNTDOWN_MS } from "@partyround/game-sdk";
import { steer } from "./host-steer";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { RoomStore } from "./room-store";
import { connect, disconnect, fireDueTimers, receive } from "./ws-handler";

const ROOM = room();
const opening = { mode: ROOM.mode, settings: ROOM.settings };
const admission = { ownerId: "ana", roomStatus: ROOM.status, maxPlayers: ROOM.maxPlayers };

const arrive = (playerId: string) =>
  connect(opening, { playerId, name: playerId.toUpperCase(), ...admission });

const ready = (playerId: string) =>
  receive(playerId, JSON.stringify({ _tag: "Room", command: { _tag: "Ready" } }));

const storedRoom = Effect.gen(function* () {
  const store = yield* RoomStore;
  return Option.getOrThrow(yield* store.load()).record.room;
});

// The host opens the room on their phone, then puts it away: the TV steers from here on.
const hostPhoneAsleep = Effect.gen(function* () {
  for (const player of ["ana", "ben", "cleo"]) yield* arrive(player);
  yield* ready("ben");
  yield* ready("cleo");
  yield* disconnect("ana");
});

const startFromTv = Effect.gen(function* () {
  yield* steer("ana", { _tag: "Room", command: { _tag: "Start" } });
  yield* TestClock.adjust(START_COUNTDOWN_MS);
  yield* fireDueTimers();
});

const dealRoles = {
  _tag: "Game",
  action: { _tag: "DealRoles", roles: [{ name: "Cleopatra" }, { name: "Napoleon" }] },
};

describe("a host step from a linked TV", () => {
  it("starts the game while the host's phone is offline", async () => {
    const host = makeRoomHost(["ana", "ben", "cleo"]);
    await runIn(host.layer, Effect.andThen(hostPhoneAsleep, startFromTv));
    const playing = await runIn(host.layer, storedRoom);
    expect(playing).toMatchObject({ _tag: "Playing", game: { _tag: "Writing" } });
  });

  it("applies a game action as the host and ends the game", async () => {
    const host = makeRoomHost(["ana", "ben", "cleo"]);
    const program = Effect.gen(function* () {
      yield* hostPhoneAsleep;
      yield* startFromTv;
      const dealt = yield* steer("ana", dealRoles);
      const guessing = yield* storedRoom;
      const ended = yield* steer("ana", { _tag: "Room", command: { _tag: "End" } });
      return { dealt, guessing, ended, finished: yield* storedRoom };
    });
    const { dealt, guessing, ended, finished } = await runIn(host.layer, program);
    expect(Option.isNone(dealt)).toBe(true);
    expect(guessing).toMatchObject({ _tag: "Playing", game: { _tag: "Guessing" } });
    expect(Option.isNone(ended)).toBe(true);
    expect(finished._tag).toBe("Finished");
    expect(host.lastSnapshot("ben")?.room._tag).toBe("Finished");
  });

  it("refuses what the room refuses, in the room's words", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const program = Effect.gen(function* () {
      yield* arrive("ana");
      return yield* steer("ana", { _tag: "Room", command: { _tag: "Start" } });
    });
    const refusal = await runIn(host.layer, program);
    expect(Option.getOrThrow(refusal).reason).toBe("NotEnoughPlayers");
  });

  it("fails a malformed step, readiness and the night as malformed, not as refusals", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const malformed = (step: unknown) =>
      steer("ana", step).pipe(
        Effect.flip,
        Effect.map((error) => (error._tag === "ProtocolError" ? error.reason : error._tag)),
      );
    const program = Effect.gen(function* () {
      yield* arrive("ana");
      return yield* Effect.all([
        malformed({ _tag: "Game", action: { _tag: "Shout" } }),
        malformed({ _tag: "Room", command: { _tag: "Ready" } }),
        malformed({ _tag: "Night", move: "Next" }),
      ]);
    });
    const reasons = await runIn(host.layer, program);
    expect(reasons).toEqual(["MalformedMessage", "MalformedMessage", "MalformedMessage"]);
  });

  it("keeps Start for the host's seat: a player's id cannot start", async () => {
    const host = makeRoomHost(["ana", "ben", "cleo"]);
    const program = Effect.gen(function* () {
      yield* hostPhoneAsleep;
      return yield* steer("ben", { _tag: "Room", command: { _tag: "Start" } });
    });
    const refusal = await runIn(host.layer, program);
    expect(Option.getOrThrow(refusal).reason).toBe("NotHost");
  });
});
