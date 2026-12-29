import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { START_COUNTDOWN_MS } from "@partyround/game-sdk";
import { builtInDeck } from "@partyround/game-signal";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { loadPack, switchGame } from "./room-setup";
import { RoomStore } from "./room-store";
import { connect, fireDueTimers, receive } from "./ws-handler";

const PLAYERS = ["ana", "ben", "cleo"] as const;
const WHO_AM_I = room({ mode: "who-am-i" });
const opening = { mode: WHO_AM_I.mode, settings: WHO_AM_I.settings };
const admission = { ownerId: "ana", roomStatus: WHO_AM_I.status, maxPlayers: 4 };

const rolesPack = {
  gameId: "who-am-i",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }, { name: "Alfred" }] },
} as const;

const kitchenDeck = { ...builtInDeck("en"), id: "kitchen", title: "Kitchen deck" };
const deckPack = { gameId: "signal", content: { deck: kitchenDeck } } as const;

const send = (playerId: string, message: unknown) => receive(playerId, JSON.stringify(message));
const roomCommand = (command: string) => ({ _tag: "Room", command: { _tag: command } });

const seatEveryone = Effect.gen(function* () {
  for (const player of PLAYERS) {
    yield* connect(opening, { playerId: player, name: player.toUpperCase(), ...admission });
    yield* send(player, roomCommand("Ready"));
  }
});

const startGame = Effect.gen(function* () {
  yield* send("ana", roomCommand("Start"));
  yield* TestClock.adjust(START_COUNTDOWN_MS);
  yield* fireDueTimers();
});

const storedRoom = RoomStore.use((store) => store.load()).pipe(Effect.map(Option.getOrThrow));

describe("Room setup from a pack", () => {
  it("keeps a pack loaded in the lobby and deals it when the game starts", async () => {
    const host = makeRoomHost(PLAYERS);
    const game = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* loadPack({ opening, pack: rolesPack });
        expect((yield* storedRoom).record.setup).toHaveLength(1);
        yield* startGame;
        return (yield* storedRoom).record;
      }),
    );
    expect(game.setup).toBeUndefined();
    expect(game.room).toMatchObject({ _tag: "Playing", game: { _tag: "Guessing" } });
  });

  it("refuses a pack made for another game", async () => {
    const host = makeRoomHost(PLAYERS);
    const refusal = await runIn(host.layer, Effect.flip(loadPack({ opening, pack: deckPack })));
    expect(refusal._tag).toBe("PackRefused");
  });

  it("applies a pack at once while the game is still in setup, and refuses it after", async () => {
    const host = makeRoomHost(PLAYERS);
    const result = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* startGame;
        yield* loadPack({ opening, pack: rolesPack });
        const dealt = (yield* storedRoom).record.room;
        const again = yield* Effect.flip(loadPack({ opening, pack: rolesPack }));
        return { dealt, again };
      }),
    );
    expect(result.dealt).toMatchObject({ game: { _tag: "Guessing" } });
    expect(result.again._tag).toBe("PackRefused");
  });

  it("switches to the next game with the table seated and tells every screen", async () => {
    const host = makeRoomHost(PLAYERS, ["tv"]);
    const switched = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* startGame;
        yield* switchGame({ opening: { ...opening, mode: "signal" }, pack: deckPack });
        const lobby = yield* storedRoom;
        for (const player of PLAYERS) yield* send(player, roomCommand("Ready"));
        yield* startGame;
        return { lobby, playing: yield* storedRoom };
      }),
    );
    expect(switched.lobby.definition.id).toBe("signal");
    expect(switched.lobby.record.room._tag).toBe("Lobby");
    expect(switched.lobby.record.room.seats.map((seat) => seat.readiness)).toEqual([
      "waiting",
      "waiting",
      "waiting",
    ]);
    expect(switched.playing.record.room).toMatchObject({
      _tag: "Playing",
      game: { _tag: "Choosing", deck: { title: "Kitchen deck" } },
    });
    expect(host.outbox.get("ben")).toContainEqual({ _tag: "Switched", mode: "signal" });
    expect(host.outbox.get("tv")).toContainEqual({ _tag: "Switched", mode: "signal" });
  });

  it("hands a night's next game of the same kind to the table without a reload", async () => {
    const host = makeRoomHost(PLAYERS, ["tv"]);
    await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* startGame;
        yield* switchGame({ opening, pack: rolesPack, move: { leaving: 0, entering: 1 } });
      }),
    );
    expect(host.outbox.get("ben")).not.toContainEqual({ _tag: "Switched", mode: "who-am-i" });
    expect(host.lastSnapshot("ben")?.room).toMatchObject({ _tag: "Lobby" });
  });

  it("sets a night's game aside and brings it back whole when the host steps back", async () => {
    const host = makeRoomHost(PLAYERS);
    const toSignal = { opening: { ...opening, mode: "signal" }, pack: deckPack } as const;
    const backToRoles = { opening, pack: rolesPack } as const;
    const result = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* loadPack({ opening, pack: rolesPack });
        yield* startGame;
        const playing = (yield* storedRoom).record.room;
        yield* switchGame({ ...toSignal, move: { leaving: 0, entering: 1 } });
        const away = yield* storedRoom;
        yield* switchGame({ ...backToRoles, move: { leaving: 1, entering: 0 } });
        const back = yield* storedRoom;
        yield* switchGame({ ...toSignal, move: { leaving: 0, entering: 1 } });
        const signalAgain = yield* storedRoom;
        return { playing, away, back, signalAgain };
      }),
    );
    expect(result.away.definition.id).toBe("signal");
    expect(result.back.definition.id).toBe("who-am-i");
    expect(result.back.record.room).toEqual(result.playing);
    expect(result.signalAgain.record.room._tag).toBe("Lobby");
    expect(host.outbox.get("ben")).toContainEqual({ _tag: "Switched", mode: "who-am-i" });
  });
});
