import { Effect, Exit, Option } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { ANSWER_HOLD_MS, START_COUNTDOWN_MS } from "@partyround/game-sdk";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { RoomStore } from "./room-store";
import { connect, disconnect, fireDueTimers, getAdmission, receive } from "./ws-handler";

const ROOM = room();
const opening = { mode: ROOM.mode, settings: ROOM.settings };
const admission = { ownerId: "ana", roomStatus: ROOM.status, maxPlayers: ROOM.maxPlayers };

const arrive = (playerId: string) =>
  connect(opening, { playerId, name: playerId.toUpperCase(), ...admission });

const send = (playerId: string, message: unknown) => receive(playerId, JSON.stringify(message));

const ready = { _tag: "Room", command: { _tag: "Ready" } };
const start = { _tag: "Room", command: { _tag: "Start" } };
const game = (action: unknown) => ({ _tag: "Game", action });

const startGame = Effect.gen(function* () {
  yield* arrive("ana");
  yield* arrive("ben");
  yield* send("ana", ready);
  yield* send("ben", ready);
  yield* send("ana", start);
  yield* TestClock.adjust(START_COUNTDOWN_MS);
  yield* fireDueTimers();
});

const end = { _tag: "Room", command: { _tag: "End" } };
const resume = { _tag: "Room", command: { _tag: "Resume" } };

const TIME_LIMIT_SECONDS = 20;
const timedQuestion = {
  id: "q1",
  question: "2 + 2?",
  controlType: "single-select",
  options: [
    { id: "a", label: "4" },
    { id: "b", label: "5" },
  ],
  correctAnswers: ["a"],
  difficulty: "easy",
  timeLimit: TIME_LIMIT_SECONDS,
};

// Ana hosts and plays: a one-question quiz whose question closes after its time limit.
const startTimedQuiz = Effect.gen(function* () {
  const quizOpening = { mode: "quiz" as const, settings: ROOM.settings };
  yield* connect(quizOpening, { playerId: "ana", name: "Ana", ...admission });
  yield* connect(quizOpening, { playerId: "ben", name: "Ben", ...admission });
  yield* send("ana", ready);
  yield* send("ben", ready);
  yield* send("ana", start);
  yield* TestClock.adjust(START_COUNTDOWN_MS);
  yield* fireDueTimers();
  yield* send("ana", game({ _tag: "Configure", questions: [timedQuestion] }));
});

const storedRoom = Effect.gen(function* () {
  const store = yield* RoomStore;
  return Option.getOrThrow(yield* store.load()).record.room;
});

describe("room host", () => {
  it("seats arriving players and sends each one a snapshot", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    await runIn(host.layer, Effect.all([arrive("ana"), arrive("ben")]));
    expect(host.lastSnapshot("ben")?.room._tag).toBe("Lobby");
    expect(host.outbox.get("ana")).toContainEqual({
      _tag: "Event",
      event: { _tag: "PlayerJoined", playerId: "ben", name: "BEN" },
    });
  });

  it("runs the countdown through the alarm and starts the game", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const state = await runIn(host.layer, Effect.andThen(startGame, storedRoom));
    expect(state._tag).toBe("Playing");
    expect(host.alarms).toContain(START_COUNTDOWN_MS);
    expect(host.lastSnapshot("ben")?.room).toMatchObject({ game: { _tag: "Writing", round: 1 } });
  });

  it("plays a Who Am I round end to end over the protocol", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const program = Effect.gen(function* () {
      yield* startGame;
      yield* send("ana", game({ _tag: "WriteRole", name: "Cleopatra" }));
      yield* send("ben", game({ _tag: "WriteRole", name: "Napoleon" }));
      const playing = yield* storedRoom;
      if (playing._tag !== "Playing") throw new Error("expected Playing");
      const guessing = playing.game as {
        turn: number;
        cards: Array<{ holder: string; position: number }>;
      };
      const first = guessing.cards.find((card) => card.position === guessing.turn)?.holder ?? "";
      const second = first === "ana" ? "ben" : "ana";
      const nameFor = (player: string) => (player === "ana" ? "Napoleon" : "Cleopatra");
      yield* send(first, game({ _tag: "Guess", guess: nameFor(first) }));
      yield* send(second, game({ _tag: "Guess", guess: nameFor(second) }));
      return yield* storedRoom;
    });
    const state = await runIn(host.layer, program);
    expect(state).toMatchObject({ _tag: "Playing", game: { _tag: "RoundOver" } });
  });

  it("answers malformed, unknown and refused messages with a typed rejection", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const replies = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        return yield* Effect.all([
          receive("ana", "{"),
          send("ana", { type: "action", action: "start", payload: {} }),
          send("ana", start),
        ]);
      }),
    );
    const reasons = replies.map((reply) => JSON.parse(Option.getOrThrow(reply)).reason);
    expect(reasons).toEqual(["MalformedMessage", "UnknownMessage", "NotEnoughPlayers"]);
  });

  it("answers a message that names itself with its id, taken or refused", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const replies = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        return yield* Effect.all([
          send("ana", { ...ready, requestId: "r1" }),
          send("ana", { ...start, requestId: "r2" }),
          send("ana", ready),
        ]);
      }),
    );
    expect(replies.map((reply) => Option.map(reply, JSON.parse))).toEqual([
      Option.some({ _tag: "Accepted", requestId: "r1" }),
      Option.some({
        _tag: "Rejected",
        reason: "NotEnoughPlayers",
        message: "Not enough players",
        requestId: "r2",
      }),
      Option.none(),
    ]);
  });

  it("refuses newcomers once the game started and lets players reconnect", async () => {
    const host = makeRoomHost(["ana", "ben", "cleo"]);
    const program = Effect.gen(function* () {
      yield* startGame;
      const late = yield* Effect.exit(arrive("cleo"));
      yield* disconnect("ben");
      const back = yield* Effect.exit(arrive("ben"));
      return { late, back };
    });
    const { late, back } = await runIn(host.layer, program);
    expect(Exit.isFailure(late)).toBe(true);
    expect(Exit.isSuccess(back)).toBe(true);
  });

  it("reports admission in the shape the join route reads", async () => {
    const host = makeRoomHost(["ana"]);
    const result = await runIn(
      host.layer,
      Effect.andThen(arrive("ana"), getAdmission(opening, { ...admission, maxPlayers: 1 })),
    );
    expect(result).toMatchObject({ allowed: false, code: "ROOM_FULL", activePlayers: 1 });
  });

  it("plays a quiz round to the end", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const quizOpening = { mode: "quiz" as const, settings: ROOM.settings };
    const question = {
      id: "q1",
      question: "2 + 2?",
      controlType: "single-select",
      options: [
        { id: "a", label: "4" },
        { id: "b", label: "5" },
      ],
      correctAnswers: ["a"],
      difficulty: "easy",
    };
    const answer = game({ _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] });
    const program = Effect.gen(function* () {
      yield* connect(quizOpening, { playerId: "ana", name: "Ana", ...admission });
      yield* connect(quizOpening, { playerId: "ben", name: "Ben", ...admission });
      yield* send("ana", ready);
      yield* send("ben", ready);
      yield* send("ana", start);
      yield* TestClock.adjust(START_COUNTDOWN_MS);
      yield* fireDueTimers();
      yield* send("ana", game({ _tag: "Configure", questions: [question] }));
      yield* send("ana", answer);
      yield* send("ben", answer);
      const shown = host.lastSnapshot("ben");
      // Next opens once the answer has been up for its hold.
      yield* TestClock.adjust(ANSWER_HOLD_MS);
      yield* send("ana", game({ _tag: "NextQuestion" }));
      return { shown, state: yield* storedRoom };
    });
    const { shown, state } = await runIn(host.layer, program);
    expect(shown?.room).toMatchObject({
      _tag: "Playing",
      game: { _tag: "Revealed", reveal: { questionId: "q1", accepted: ["a"] } },
    });
    expect(state).toMatchObject({ _tag: "Playing", game: { _tag: "RoundOver" } });
    expect(JSON.stringify(host.lastSnapshot("ben"))).not.toContain("correctAnswers");
  });

  it("shows a quiz question's answer when its time runs out", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const program = Effect.gen(function* () {
      yield* startTimedQuiz;
      yield* send(
        "ana",
        game({ _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] }),
      );
      yield* TestClock.adjust(TIME_LIMIT_SECONDS * 1000);
      yield* fireDueTimers();
      return yield* storedRoom;
    });
    const state = await runIn(host.layer, program);
    expect(state).toMatchObject({ _tag: "Playing", game: { _tag: "Revealed", index: 0 } });
  });

  it("brings an ended game back with its question clock where it stopped", async () => {
    const host = makeRoomHost(["ana", "ben"]);
    const roomOf = (player: string) => host.lastSnapshot(player)?.room;
    const halfLimit = (TIME_LIMIT_SECONDS * 1000) / 2;
    const longBreak = 10 * TIME_LIMIT_SECONDS * 1000;
    const program = Effect.gen(function* () {
      yield* startTimedQuiz;
      const before = roomOf("ben");
      yield* TestClock.adjust(halfLimit);
      yield* send("ana", end);
      expect(roomOf("ben")?._tag).toBe("Finished");

      yield* TestClock.adjust(longBreak);
      yield* fireDueTimers();
      expect(roomOf("ben")?._tag).toBe("Finished");

      yield* send("ben", resume);
      expect(roomOf("ben")?._tag).toBe("Finished");
      yield* send("ana", resume);
      expect(roomOf("ben")).toEqual(before);

      yield* TestClock.adjust(halfLimit - 1);
      yield* fireDueTimers();
      expect(roomOf("ben")).toEqual(before);
      yield* TestClock.adjust(1);
      yield* fireDueTimers();
      expect(roomOf("ben")).toMatchObject({ _tag: "Playing", game: { _tag: "Revealed" } });
    });
    await runIn(host.layer, program);
  });
});
