import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Ref } from "effect";
import { RoomPlan, type Room } from "@partyround/schema";
import {
  QueueService,
  SessionService,
  type EndSessionRequest,
  type Lineup,
  type RoomSetupRequest,
} from "@partyround/server-room-contract";
import {
  fakeRoomGateway,
  fakeRoomService,
  lobbyRoom,
  owner,
} from "@partyround/server-room-contract/testing";
import {
  recordingQuestionIndex,
  type RecordedQuestions,
} from "@partyround/server-ai-contract/testing";
import { imageServices } from "@partyround/server-images/testing";
import { memoryGameNightRepository, memoryPackRepository } from "./testing/library-fakes";
import { boardPack, fridayNight, quizPack, rolesPack } from "./testing/library-fixtures";
import { RoomPlanService } from "@partyround/server-library-contract";
import { GameNightServiceLive } from "./game-night-service";
import { PackServiceLive } from "./pack-service";
import { RoomPlanServiceLive } from "./room-plan-service";

const fridayPlan = RoomPlan.cases.Playing.make({
  night: {
    gameNightId: fridayNight.id,
    title: fridayNight.title,
    games: [
      { gameId: "quiz", packId: quizPack.id, packTitle: quizPack.title },
      { gameId: "board", packId: boardPack.id, packTitle: boardPack.title },
      { gameId: "who-am-i", packId: rolesPack.id, packTitle: rolesPack.title },
    ],
  },
  index: 0,
});

// The fake room service hands every new room this code.
const CREATED_CODE = "NEW123";

type Call = {
  readonly action: "load" | "start" | "end" | "announce";
  readonly request?: RoomSetupRequest | EndSessionRequest;
};

const LOBBY: Lineup = { players: 3, phase: "Lobby" };

const setup = (lineup: Lineup) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const index = recordingQuestionIndex();
    const record =
      (action: Call["action"]) => (_code: string, request: RoomSetupRequest | EndSessionRequest) =>
        Ref.update(calls, (all) => [...all, { action, request }]);
    const gateway = fakeRoomGateway({
      lineup: () => Effect.succeed(lineup),
      loadPack: record("load"),
      startSession: record("start"),
      endSession: record("end"),
      announceChange: () => Ref.update(calls, (all) => [...all, { action: "announce" } as Call]),
    });
    const layer = RoomPlanServiceLive.pipe(
      Layer.provide(GameNightServiceLive),
      Layer.provideMerge(PackServiceLive),
      Layer.provide(memoryPackRepository([rolesPack, quizPack, boardPack])),
      Layer.provide(memoryGameNightRepository([fridayNight])),
      Layer.provide(imageServices()),
      Layer.provideMerge(fakeRoomService([lobbyRoom, { ...lobbyRoom, code: CREATED_CODE }])),
      Layer.provide(gateway),
      Layer.provide(index.layer),
    );
    return { calls, layer, recorded: index.recorded };
  });

const withPlans = <A, E>(
  run: (
    plans: RoomPlanService["Service"],
    calls: Ref.Ref<ReadonlyArray<Call>>,
    recorded: ReadonlyArray<RecordedQuestions>,
  ) => Effect.Effect<A, E, SessionService | QueueService>,
  lineup: Lineup = LOBBY,
) =>
  Effect.gen(function* () {
    const { calls, layer, recorded } = yield* setup(lineup);
    return yield* RoomPlanService.use((plans) => run(plans, calls, recorded)).pipe(
      Effect.provide(layer),
    );
  });

// The room's setup calls, without the announcements that tell its clients of a queue change.
const setupCalls = (calls: Ref.Ref<ReadonlyArray<Call>>) =>
  Ref.get(calls).pipe(Effect.map((all) => all.filter((call) => call.action !== "announce")));

const lastCall = (calls: Ref.Ref<ReadonlyArray<Call>>) =>
  setupCalls(calls).pipe(Effect.map((all) => all.at(-1)));

describe("RoomPlanService", () => {
  it.effect("remembers a loaded pack's questions as played by the owner and in the room", () =>
    withPlans((plans, _calls, recorded) =>
      Effect.gen(function* () {
        const room = yield* plans.start(owner.id, fridayNight.id);
        expect(recorded).toEqual([
          {
            scope: { ownerId: owner.id, roomId: room.id },
            questions: [{ question: "Capital of France?", answer: "Paris", theme: undefined }],
            source: "played",
          },
        ]);
      }),
    ),
  );

  it.effect("opens a saved night as a room with its games queued, the first one started", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const room = yield* plans.start(owner.id, fridayNight.id);
        expect(room.plan).toBeUndefined();
        expect(room.mode).toBe("quiz");
        const [call] = yield* setupCalls(calls);
        expect(call).toMatchObject({ action: "start", request: { pack: { gameId: "quiz" } } });
        const queued = yield* QueueService.use((queue) => queue.list(room));
        expect(queued.map((game) => game.gameId)).toEqual(["board", "who-am-i"]);
      }),
    ),
  );

  it.effect("starts the queue's next game, and takes it off the queue once it started", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const room = yield* plans.start(owner.id, fridayNight.id);
        const next = yield* plans.next(owner.id, room);
        expect(next.mode).toBe("board");
        expect(yield* lastCall(calls)).toMatchObject({
          action: "start",
          request: { opening: { mode: "board" }, pack: { gameId: "board" } },
        });
        const queued = yield* QueueService.use((queue) => queue.list(room));
        expect(queued.map((game) => game.gameId)).toEqual(["who-am-i"]);
        yield* plans.startNext(owner.id, room);
        const empty = yield* Effect.flip(plans.startNext(owner.id, room));
        expect(empty._tag).toBe("LibraryRejectedError");
      }),
    ),
  );

  it.effect("queues any game with its own pack, in the order the host sets", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const quiz = yield* plans.queueGame(owner.id, lobbyRoom, {
          gameId: "quiz",
          packId: quizPack.id,
        });
        const board = yield* plans.queueGame(owner.id, lobbyRoom, { gameId: "board" });
        const wrong = yield* Effect.flip(
          plans.queueGame(owner.id, lobbyRoom, { gameId: "board", packId: quizPack.id }),
        );
        expect(wrong._tag).toBe("LibraryRejectedError");
        const reordered = yield* plans.reorderQueue(owner.id, lobbyRoom, [board.id, quiz.id]);
        expect(reordered.map((game) => game.gameId)).toEqual(["board", "quiz"]);
        yield* plans.removeQueued(owner.id, lobbyRoom, board.id);
        const left = yield* QueueService.use((queue) => queue.list(lobbyRoom));
        expect(left.map((game) => game.gameId)).toEqual(["quiz"]);
        // Two games queued, one reorder, one removal: the room heard of each.
        const announced = (yield* Ref.get(calls)).filter((call) => call.action === "announce");
        expect(announced).toHaveLength(4);
      }),
    ),
  );

  // Rooms opened from a night before queues follow its plan to the end.
  it.effect("moves a room that follows a night's plan to its next game, and back", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const room: Room = { ...lobbyRoom, plan: fridayPlan };
        const next = yield* plans.next(owner.id, room);
        expect(next).toMatchObject({ mode: "board", plan: { _tag: "Playing", index: 1 } });
        expect(yield* lastCall(calls)).toMatchObject({
          action: "start",
          request: { opening: { mode: "board" }, move: { leaving: 0, entering: 1 } },
        });
        const back = yield* plans.previous(owner.id, { ...lobbyRoom, plan: next.plan });
        expect(back).toMatchObject({ mode: "quiz", plan: { _tag: "Playing", index: 0 } });
        const first = yield* Effect.flip(
          plans.previous(owner.id, { ...lobbyRoom, plan: back.plan }),
        );
        expect(first._tag).toBe("LibraryRejectedError");
      }),
    ),
  );

  it.effect("names the loaded pack on the room, for the lobby", () =>
    withPlans((plans) =>
      Effect.gen(function* () {
        const room = yield* plans.start(owner.id, fridayNight.id);
        expect(room.settings.pack).toEqual({
          packId: quizPack.id,
          title: "Pub quiz",
          count: 1,
          unit: "questions",
          language: "en",
        });
      }),
    ),
  );

  it.effect("loads a pack of the room's game into the lobby of the game on the table", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        yield* plans.loadPack(owner.id, lobbyRoom, quizPack.id);
        expect(yield* lastCall(calls)).toMatchObject({ action: "load" });
      }),
    ),
  );

  it.effect("starts the next game with a pack of another game while the table waits", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        yield* plans.loadPack(owner.id, lobbyRoom, rolesPack.id);
        expect(yield* lastCall(calls)).toMatchObject({
          action: "start",
          request: { opening: { mode: "who-am-i" }, pack: { gameId: "who-am-i" } },
        });
        expect((yield* SessionService.use((s) => s.current(lobbyRoom))).gameId).toBe("who-am-i");
      }),
    ),
  );

  it.effect("starts a game anew with a pack loaded after it finished", () =>
    withPlans(
      (plans, calls) =>
        Effect.gen(function* () {
          yield* plans.loadPack(owner.id, lobbyRoom, quizPack.id);
          expect(yield* lastCall(calls)).toMatchObject({
            action: "start",
            request: { opening: { mode: "quiz" } },
          });
        }),
      { players: 3, phase: "Finished" },
    ),
  );

  it.effect("refuses a pack of another game in the middle of a game", () =>
    withPlans(
      (plans, calls) =>
        Effect.gen(function* () {
          const refused = yield* Effect.flip(plans.loadPack(owner.id, lobbyRoom, rolesPack.id));
          expect(refused._tag).toBe("RoomPackRefusedError");
          expect(yield* Ref.get(calls)).toEqual([]);
        }),
      { players: 3, phase: "Playing" },
    ),
  );

  it.effect("starts any game in the room, with the room told before the table", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const session = yield* plans.startSession(owner.id, lobbyRoom, {
          gameId: "board",
          packId: boardPack.id,
        });
        expect(session).toMatchObject({ gameId: "board", packId: boardPack.id });
        expect(yield* lastCall(calls)).toMatchObject({
          action: "start",
          request: { opening: { mode: "board" }, pack: { gameId: "board" } },
        });
      }),
    ),
  );

  it.effect("starts a game with no pack, and the lobby names none", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const room = { ...lobbyRoom, settings: { maxPlayers: 4, pack: undefined } };
        yield* plans.startSession(owner.id, room, { gameId: "who-am-i" });
        const call = yield* lastCall(calls);
        expect(call?.request).not.toHaveProperty("pack");
        expect(call?.request?.opening.settings.pack).toBeUndefined();
      }),
    ),
  );

  it.effect("refuses a game's pack for another game", () =>
    withPlans((plans) =>
      Effect.gen(function* () {
        const request = { gameId: "board" as const, packId: quizPack.id };
        const refused = yield* Effect.flip(plans.startSession(owner.id, lobbyRoom, request));
        expect(refused._tag).toBe("LibraryRejectedError");
      }),
    ),
  );

  it.effect("refuses a game that seats fewer players than the room holds", () =>
    withPlans(
      (plans, calls) =>
        Effect.gen(function* () {
          const request = { gameId: "board" as const };
          const refused = yield* Effect.flip(plans.startSession(owner.id, lobbyRoom, request));
          expect(refused._tag).toBe("RoomPackRefusedError");
          expect(yield* Ref.get(calls)).toEqual([]);
          const session = yield* SessionService.use((sessions) => sessions.current(lobbyRoom));
          expect(session.gameId).toBe("quiz");
        }),
      { players: 12, phase: "Lobby" },
    ),
  );

  it.effect("ends the game on the table and clears the pack it named", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const ended = yield* plans.endSession(owner.id, lobbyRoom);
        expect(ended.endedAt).toBeDefined();
        expect(yield* lastCall(calls)).toMatchObject({
          action: "end",
          request: { opening: { mode: "quiz" } },
        });
      }),
    ),
  );

  it.effect("loads a quiz pack into a plain room as a topic grid when the host asks", () =>
    withPlans((plans, calls) =>
      Effect.gen(function* () {
        const round = { gameId: "quiz" as const, settings: { topicGrid: true } };
        yield* plans.loadPack(owner.id, lobbyRoom, quizPack.id, round);
        const [call] = yield* Ref.get(calls);
        expect(call).toMatchObject({ action: "load", request: { round } });
      }),
    ),
  );
});
