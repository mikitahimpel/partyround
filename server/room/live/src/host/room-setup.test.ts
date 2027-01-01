import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { START_COUNTDOWN_MS } from "@partyround/game-sdk";
import { builtInSet } from "@partyround/game-board";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { endSession, loadPack, startSession } from "./room-setup";
import { RoomStore } from "./room-store";
import { connect, disconnect, fireDueTimers, receive } from "./ws-handler";

const PLAYERS = ["ana", "ben", "cleo"] as const;
const WHO_AM_I = room({ mode: "who-am-i" });
const opening = { mode: WHO_AM_I.mode, settings: WHO_AM_I.settings };
const admission = { ownerId: "ana", roomStatus: WHO_AM_I.status, maxPlayers: 4 };

const rolesPack = {
  gameId: "who-am-i",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }, { name: "Alfred" }] },
} as const;

const pubSet = { ...builtInSet("en"), id: "pub", title: "Pub board" };
const boardPack = { gameId: "board", content: { set: pubSet } } as const;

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

  it("tells every player in the lobby which pack now waits, and leaves the TV out", async () => {
    const host = makeRoomHost(PLAYERS, ["tv"]);
    const pack = { packId: "pack-1", title: "Heroes", count: 3, unit: "roles" };
    await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* loadPack({
          opening: { ...opening, settings: { ...opening.settings, pack } },
          pack: rolesPack,
        });
      }),
    );
    for (const player of PLAYERS) {
      expect(host.outbox.get(player)).toContainEqual({ _tag: "PackLoaded", pack });
    }
    expect(host.outbox.get("tv")).not.toContainEqual({ _tag: "PackLoaded", pack });
  });

  it("refuses a pack made for another game", async () => {
    const host = makeRoomHost(PLAYERS);
    const refusal = await runIn(host.layer, Effect.flip(loadPack({ opening, pack: boardPack })));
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
        yield* startSession({ opening: { ...opening, mode: "board" }, pack: boardPack });
        const lobby = yield* storedRoom;
        for (const player of PLAYERS) yield* send(player, roomCommand("Ready"));
        yield* startGame;
        return { lobby, playing: yield* storedRoom };
      }),
    );
    expect(switched.lobby.definition.id).toBe("board");
    expect(switched.lobby.record.room._tag).toBe("Lobby");
    expect(switched.lobby.record.room.seats.map((seat) => seat.readiness)).toEqual([
      "waiting",
      "waiting",
      "waiting",
    ]);
    expect(switched.playing.record.room).toMatchObject({
      _tag: "Playing",
      game: { _tag: "Setup", set: { title: "Pub board" } },
    });
    expect(host.outbox.get("ben")).toContainEqual({ _tag: "Switched", mode: "board" });
    expect(host.outbox.get("tv")).toContainEqual({ _tag: "Switched", mode: "board" });
  });

  it("hands a night's next game of the same kind to the table without a reload", async () => {
    const host = makeRoomHost(PLAYERS, ["tv"]);
    await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* startGame;
        yield* startSession({ opening, pack: rolesPack, move: { leaving: 0, entering: 1 } });
      }),
    );
    expect(host.outbox.get("ben")).not.toContainEqual({ _tag: "Switched", mode: "who-am-i" });
    expect(host.lastSnapshot("ben")?.room).toMatchObject({ _tag: "Lobby" });
  });

  it("sets a night's game aside and brings it back whole when the host steps back", async () => {
    const host = makeRoomHost(PLAYERS);
    const toBoard = { opening: { ...opening, mode: "board" }, pack: boardPack } as const;
    const backToRoles = { opening, pack: rolesPack } as const;
    const result = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* loadPack({ opening, pack: rolesPack });
        yield* startGame;
        const playing = (yield* storedRoom).record.room;
        yield* startSession({ ...toBoard, move: { leaving: 0, entering: 1 } });
        const away = yield* storedRoom;
        yield* startSession({ ...backToRoles, move: { leaving: 1, entering: 0 } });
        const back = yield* storedRoom;
        yield* startSession({ ...toBoard, move: { leaving: 0, entering: 1 } });
        const boardAgain = yield* storedRoom;
        return { playing, away, back, boardAgain };
      }),
    );
    expect(result.away.definition.id).toBe("board");
    expect(result.back.definition.id).toBe("who-am-i");
    expect(result.back.record.room).toEqual(result.playing);
    expect(result.boardAgain.record.room._tag).toBe("Lobby");
    expect(host.outbox.get("ben")).toContainEqual({ _tag: "Switched", mode: "who-am-i" });
  });
});

const quizPack = (question: string) =>
  ({
    gameId: "quiz",
    content: {
      questions: [
        {
          id: "q1",
          question,
          controlType: "text-input",
          options: [],
          correctAnswers: ["Paris"],
          difficulty: "easy",
        },
      ],
    },
  }) as const;

const openingOf = (mode: "quiz" | "who-am-i" | "board") => ({ ...opening, mode });

const tableNow = Effect.map(storedRoom, (stored) => ({
  game: stored.definition.id,
  phase: stored.record.room._tag,
  seats: stored.record.room.seats.map((seat) => seat.playerId),
}));

describe("Room sessions", () => {
  it("plays quiz, who am I, board and quiz again in one room, the table seated", async () => {
    const host = makeRoomHost(PLAYERS, ["tv"]);
    const visits = await runIn(
      host.layer,
      Effect.gen(function* () {
        const quiz = openingOf("quiz");
        for (const player of PLAYERS) {
          yield* connect(quiz, { playerId: player, name: player.toUpperCase(), ...admission });
        }
        yield* startSession({ opening: quiz, pack: quizPack("Capital of France?") });
        const steps = [yield* tableNow];
        yield* startSession({ opening: openingOf("who-am-i"), pack: rolesPack });
        steps.push(yield* tableNow);
        yield* startSession({ opening: openingOf("board"), pack: boardPack });
        for (const player of PLAYERS) yield* send(player, roomCommand("Ready"));
        yield* startGame;
        steps.push(yield* tableNow);
        yield* startSession({ opening: quiz, pack: quizPack("Capital of Italy?") });
        steps.push(yield* tableNow);
        return steps;
      }),
    );
    expect(visits).toEqual([
      { game: "quiz", phase: "Lobby", seats: [...PLAYERS] },
      { game: "who-am-i", phase: "Lobby", seats: [...PLAYERS] },
      { game: "board", phase: "Playing", seats: [...PLAYERS] },
      { game: "quiz", phase: "Lobby", seats: [...PLAYERS] },
    ]);
    for (const mode of ["who-am-i", "board", "quiz"]) {
      expect(host.outbox.get("ben")).toContainEqual({ _tag: "Switched", mode });
      expect(host.outbox.get("tv")).toContainEqual({ _tag: "Switched", mode });
    }
  });

  it("ends the game on the table into its lobby, the table seated and no pack waiting", async () => {
    const host = makeRoomHost(PLAYERS, ["tv"]);
    const ended = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        yield* loadPack({ opening, pack: rolesPack });
        yield* startGame;
        yield* endSession(opening);
        return yield* storedRoom;
      }),
    );
    expect(ended.definition.id).toBe("who-am-i");
    expect(ended.record.room._tag).toBe("Lobby");
    expect(ended.record.room.seats.map((seat) => seat.playerId)).toEqual([...PLAYERS]);
    expect(ended.record.setup).toBeUndefined();
    expect(ended.record.timers).toEqual([]);
    expect(host.outbox.get("ben")).not.toContainEqual({ _tag: "Switched", mode: "who-am-i" });
    expect(host.lastSnapshot("ben")?.room).toMatchObject({ _tag: "Lobby" });
  });

  it("seats everyone connected in the next game, even a player the last one let go", async () => {
    const host = makeRoomHost(PLAYERS);
    const next = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* seatEveryone;
        // A socket that closes during the switch takes its player's seat with it.
        yield* disconnect("cleo");
        yield* startSession({ opening: openingOf("board"), pack: boardPack });
        return yield* tableNow;
      }),
    );
    expect(next.seats).toEqual([...PLAYERS]);
  });
});
