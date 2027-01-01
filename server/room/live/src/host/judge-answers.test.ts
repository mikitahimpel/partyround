import { Clock, Effect, Layer, Option } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { START_COUNTDOWN_MS, type JudgeVerdict } from "@partyround/game-sdk";
import { fakeAnswerJudge } from "@partyround/server-room-contract/testing";
import { judgeWaitingAnswers } from "./judge-answers";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { RoomStore } from "./room-store";
import { connect, fireDueTimers, receive } from "./ws-handler";

const ROOM = room({ mode: "board", maxPlayers: 6, settings: { maxPlayers: 6 } });
const opening = { mode: ROOM.mode, settings: ROOM.settings };
const admission = { ownerId: "ana", roomStatus: ROOM.status, maxPlayers: ROOM.maxPlayers };
const PLAYERS = ["ana", "ben", "cleo"];
// Long enough for any question to be read out and the buzzers to open.
const READING_MS = 10_000;

const send = (playerId: string, message: unknown) => receive(playerId, JSON.stringify(message));
const game = (action: unknown) => ({ _tag: "Game", action });

const stored = Effect.gen(function* () {
  const store = yield* RoomStore;
  return Option.getOrThrow(yield* store.load());
});

const gameState = Effect.map(stored, (current) => {
  const roomState = current.record.room;
  if (roomState._tag !== "Playing") throw new Error(`expected Playing, got ${roomState._tag}`);
  return roomState.game as { readonly _tag: string; readonly verdict?: unknown };
});

// Ana creates the room and plays: a Board without a host, Ben buzzes and types a near miss.
const typeANearMiss = Effect.gen(function* () {
  for (const playerId of PLAYERS) {
    yield* connect(opening, { playerId, name: playerId.toUpperCase(), ...admission });
  }
  for (const playerId of PLAYERS)
    yield* send(playerId, { _tag: "Room", command: { _tag: "Ready" } });
  yield* send("ana", { _tag: "Room", command: { _tag: "Start" } });
  yield* TestClock.adjust(START_COUNTDOWN_MS);
  yield* fireDueTimers();
  yield* send("ana", game({ _tag: "SetHost", host: "none" }));
  yield* send("ana", game({ _tag: "Begin" }));
  yield* send("ana", game({ _tag: "PickCell", theme: 1, row: 0 }));
  yield* TestClock.adjust(READING_MS);
  yield* fireDueTimers();
  yield* send("ben", game({ _tag: "Buzz" }));
  yield* send("ben", game({ _tag: "SubmitAnswer", text: "Cold box" }));
});

const hostWithJudge = (verdict: JudgeVerdict) => {
  const host = makeRoomHost(PLAYERS);
  const judge = fakeAnswerJudge(verdict);
  return { host, judge, layer: Layer.merge(host.layer, judge.layer) };
};

describe("The room's AI judge", () => {
  it("keeps a typed answer for the judge and asks for the alarm at once", async () => {
    const { host, layer } = hostWithJudge("yes");
    const program = Effect.gen(function* () {
      yield* typeANearMiss;
      const now = yield* Clock.currentTimeMillis;
      const current = yield* stored;
      return { now, judging: current.record.judging ?? [], phase: (yield* gameState)._tag };
    });
    const result = await runIn(layer, program);
    expect(result.phase).toBe("Checking");
    expect(result.judging).toMatchObject([{ response: "Cold box", locale: "en" }]);
    expect(host.alarms.at(-1)).toBe(result.now);
  });

  it("plays the verdict into the game, in the name of the room's host's quota", async () => {
    const { judge, layer } = hostWithJudge("yes");
    const program = Effect.gen(function* () {
      yield* typeANearMiss;
      const judged = yield* judgeWaitingAnswers();
      const current = yield* stored;
      return { judged, judging: current.record.judging, state: yield* gameState };
    });
    const result = await runIn(layer, program);
    expect(result.judged).toBe(1);
    expect(result.judging).toBeUndefined();
    expect(result.state).toMatchObject({ _tag: "Revealed", verdict: { correct: true, by: "ai" } });
    expect(judge.asked.map((entry) => entry.ownerId)).toEqual(["ana"]);
  });

  it("puts an unsure answer to the players' vote", async () => {
    const { layer } = hostWithJudge("unsure");
    const program = Effect.gen(function* () {
      yield* typeANearMiss;
      yield* judgeWaitingAnswers();
      return yield* gameState;
    });
    expect((await runIn(layer, program))._tag).toBe("Voting");
  });

  it("has nothing to do when no answer waits", async () => {
    const { judge, layer } = hostWithJudge("yes");
    const program = Effect.gen(function* () {
      for (const playerId of PLAYERS) {
        yield* connect(opening, { playerId, name: playerId, ...admission });
      }
      return yield* judgeWaitingAnswers();
    });
    expect(await runIn(layer, program)).toBe(0);
    expect(judge.asked).toEqual([]);
  });
});
