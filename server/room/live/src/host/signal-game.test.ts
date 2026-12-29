import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { START_COUNTDOWN_MS } from "@partyround/game-sdk";
import { CLUE_WINDOW_MS, SEND_WINDOW_MS } from "@partyround/game-signal";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { connect, fireDueTimers, receive } from "./ws-handler";

const PLAYERS = ["ana", "ben", "cleo", "dan"] as const;
const ROOM = room({ mode: "signal", maxPlayers: 4 });
const opening = { mode: ROOM.mode, settings: ROOM.settings };
const admission = { ownerId: "ana", roomStatus: ROOM.status, maxPlayers: ROOM.maxPlayers };

type GameView = {
  readonly _tag: string;
  readonly round?: { readonly number: number; readonly senderId: string };
  readonly viewer?: { readonly _tag: string; readonly targetIndex?: number };
  readonly standings?: ReadonlyArray<{ readonly playerId: string; readonly rank: number }>;
};

const send = (playerId: string, message: unknown) => receive(playerId, JSON.stringify(message));
const roomCommand = (command: string) => ({ _tag: "Room", command: { _tag: command } });
const game = (action: unknown) => ({ _tag: "Game", action });

const startGame = Effect.gen(function* () {
  for (const player of PLAYERS) {
    yield* connect(opening, { playerId: player, name: player.toUpperCase(), ...admission });
    yield* send(player, roomCommand("Ready"));
  }
  yield* send("ana", roomCommand("Start"));
  yield* TestClock.adjust(START_COUNTDOWN_MS);
  yield* fireDueTimers();
});

describe("Signal in the room host", () => {
  it("plays a full four-player game with timers, keeping the target from guessers", async () => {
    const host = makeRoomHost(PLAYERS);
    const viewOf = (player: string) => host.lastSnapshot(player)?.room.game as GameView;
    const leaks: Array<string> = [];
    const recordLeaks = (senderId: string) => {
      for (const player of PLAYERS.filter((other) => other !== senderId)) {
        if (JSON.stringify(viewOf(player)).includes("targetIndex")) leaks.push(player);
      }
    };

    const playRound = (roundNumber: number) =>
      Effect.gen(function* () {
        const senderId = viewOf("ana").round?.senderId ?? "";
        const targetIndex = viewOf(senderId).viewer?.targetIndex ?? -1;
        recordLeaks(senderId);
        yield* send(senderId, game({ _tag: "SendClues", picks: [0, 5, 10] }));
        recordLeaks(senderId);
        const guessers = PLAYERS.filter((player) => player !== senderId);
        yield* send(guessers[0] ?? "", game({ _tag: "Lock", candidateIndex: targetIndex }));
        yield* TestClock.adjust(CLUE_WINDOW_MS);
        yield* fireDueTimers();
        for (const guesser of guessers.slice(1)) {
          yield* send(guesser, game({ _tag: "Lock", candidateIndex: targetIndex }));
        }
        expect(viewOf(senderId)).toMatchObject({
          _tag: "RoundOver",
          round: { number: roundNumber },
        });
        yield* send("ana", game({ _tag: "NextRound" }));
      });

    const program = Effect.gen(function* () {
      yield* startGame;
      yield* send("ana", game({ _tag: "Begin" }));
      yield* TestClock.adjust(SEND_WINDOW_MS);
      yield* fireDueTimers();
      expect(viewOf("ben")).toMatchObject({ _tag: "RoundOver", round: { number: 1 } });
      yield* send("ana", game({ _tag: "NextRound" }));
      for (const roundNumber of [2, 3, 4]) yield* playRound(roundNumber);
    });

    await runIn(host.layer, program);
    expect(leaks).toEqual([]);
    const over = viewOf("dan");
    expect(over._tag).toBe("GameOver");
    expect(over.standings).toHaveLength(PLAYERS.length);
    expect(over.standings?.[0]?.rank).toBe(1);
  });
});

describe("ending and resuming a game in the room host", () => {
  it("brings the game back with its clock where it stopped", async () => {
    const host = makeRoomHost(PLAYERS);
    const roomOf = (player: string) => host.lastSnapshot(player)?.room;
    const halfWindow = SEND_WINDOW_MS / 2;
    const longBreak = 10 * SEND_WINDOW_MS;

    const program = Effect.gen(function* () {
      yield* startGame;
      yield* send("ana", game({ _tag: "Begin" }));
      const before = roomOf("ben");
      yield* TestClock.adjust(halfWindow);
      yield* send("ana", roomCommand("End"));
      expect(roomOf("ben")?._tag).toBe("Finished");

      yield* TestClock.adjust(longBreak);
      yield* fireDueTimers();
      expect(roomOf("ben")?._tag).toBe("Finished");

      yield* send("ben", roomCommand("Resume"));
      expect(roomOf("ben")?._tag).toBe("Finished");
      yield* send("ana", roomCommand("Resume"));
      expect(roomOf("ben")).toEqual(before);

      yield* TestClock.adjust(halfWindow - 1);
      yield* fireDueTimers();
      expect(roomOf("ben")).toEqual(before);
      yield* TestClock.adjust(1);
      yield* fireDueTimers();
      expect(roomOf("ben")).toMatchObject({ _tag: "Playing", game: { _tag: "RoundOver" } });
    });

    await runIn(host.layer, program);
  });
});
