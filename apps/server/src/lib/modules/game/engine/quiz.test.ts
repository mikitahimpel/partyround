import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameEngine } from "@party-games/server-core";
import { QuizEngineLive } from "./quiz";
import { GameServiceLive } from "../game-service";
import { GameRepository } from "../game-repository";
import { PlayerServiceLive } from "../player-service";
import { PlayerRepository } from "../player-repository";
import { QuizRepository } from "../quiz-repository";
import { WsBroadcast } from "../ws-broadcast";

const broadcasts: any[] = [];
let gameRow: any = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
const storedQuestions: any[] = [];
const storedAnswers: any[] = [];

const MockGameRepo = Layer.succeed(GameRepository, {
  insert: () => Effect.succeed(gameRow),
  findFirst: () => Effect.succeed(gameRow),
  updateStatus: (status) => {
    gameRow = { ...gameRow, status };
    return Effect.succeed(gameRow);
  },
  updateActiveRound: ({ activeRound, status }) => {
    gameRow = { ...gameRow, activeRound, status };
    return Effect.succeed(gameRow);
  },
  updateActiveRolePosition: (position) => {
    gameRow = { ...gameRow, activeRolePosition: position };
    return Effect.succeed(gameRow);
  },
});

const twoPlayers = [
  { userId: "u1", isAdmin: true, status: "ready" as const },
  { userId: "u2", isAdmin: false, status: "ready" as const },
];

const MockPlayerRepo = Layer.succeed(PlayerRepository, {
  insert: (args) => Effect.succeed(args),
  findAll: () => Effect.succeed(twoPlayers),
  findByUserId: () => Effect.succeed(undefined),
  updateStatus: (userId, status) => Effect.succeed({ userId, isAdmin: false, status }),
  remove: () => Effect.succeed(undefined as void),
});

const MockQuizRepo = Layer.succeed(QuizRepository, {
  insertQuestions: (questions) => {
    storedQuestions.push(...questions);
    return Effect.void;
  },
  getQuestionsByRound: (round) => Effect.succeed(storedQuestions.filter((q) => q.round === round)),
  createAnswer: (args) => {
    const row = { ...args, id: crypto.randomUUID() };
    storedAnswers.push(row);
    return Effect.succeed(row as any);
  },
  getAnswersByQuestion: (questionId) =>
    Effect.succeed(storedAnswers.filter((a) => a.questionId === questionId)),
  createTeams: () => Effect.void,
  getTeams: () => Effect.succeed([]),
  recordSeenQuestions: () => Effect.void,
  getSeenQuestionHashes: () => Effect.succeed([]),
});

const MockBroadcast = Layer.succeed(WsBroadcast, {
  broadcast: (msg) => {
    broadcasts.push(msg);
    return Effect.void;
  },
  send: () => Effect.void,
});

const makeTestLayer = (playerRepo = MockPlayerRepo) =>
  QuizEngineLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        GameServiceLive.pipe(Layer.provide(MockGameRepo)),
        PlayerServiceLive.pipe(Layer.provide(playerRepo)),
        MockQuizRepo,
        MockBroadcast,
      ),
    ),
  );

describe("Quiz Engine", () => {
  test("setup creates game in planning state", async () => {
    gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
    broadcasts.length = 0;

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.setup([
          { userId: "u1", isAdmin: true, status: "ready" },
          { userId: "u2", isAdmin: false, status: "ready" },
        ]);
      }).pipe(Effect.provide(makeTestLayer())),
    );

    expect(result.game.status).toBe("planning");
    expect(result.game.activeRound).toBe(1);
    expect(broadcasts.length).toBeGreaterThan(0);
  });

  test("load-questions action stores questions and broadcasts them", async () => {
    gameRow = { id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 };
    storedQuestions.length = 0;
    broadcasts.length = 0;

    const questions = [
      {
        id: "q1",
        question: "What is 2+2?",
        controlType: "single-select" as const,
        options: [
          { id: "a", label: "3" },
          { id: "b", label: "4" },
        ],
        correctAnswers: ["b"],
        difficulty: "easy" as const,
      },
      {
        id: "q2",
        question: "Capital of France?",
        controlType: "single-select" as const,
        options: [
          { id: "c", label: "Berlin" },
          { id: "d", label: "Paris" },
        ],
        correctAnswers: ["d"],
        difficulty: "medium" as const,
      },
    ];

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.handleAction({
          action: "load-questions",
          payload: { questions },
          userId: "u1",
        });
      }).pipe(Effect.provide(makeTestLayer())),
    );

    expect(storedQuestions).toHaveLength(2);
    expect(storedQuestions[0].round).toBe(1);
    expect(storedQuestions[0].position).toBe(0);
    expect(storedQuestions[1].position).toBe(1);
    expect(result.events).toHaveLength(2);
    expect(result.events[0].entity).toBe("question");
    expect(result.events[0].action).toBe("insert");
  });

  test("submit-answer with correct answer scores points", async () => {
    gameRow = { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 };
    storedQuestions.length = 0;
    storedAnswers.length = 0;
    broadcasts.length = 0;
    storedQuestions.push({
      id: "q1",
      question: "What is 2+2?",
      controlType: "single-select",
      options: [
        { id: "a", label: "3" },
        { id: "b", label: "4" },
      ],
      correctAnswers: ["b"],
      difficulty: "easy",
      round: 1,
      position: 0,
      points: 10,
    });

    await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.handleAction({
          action: "submit-answer",
          payload: { questionId: "q1", selectedOptionIds: ["b"] },
          userId: "u1",
        });
      }).pipe(Effect.provide(makeTestLayer())),
    );

    expect(storedAnswers).toHaveLength(1);
    expect(storedAnswers[0].isCorrect).toBe(true);
    expect(storedAnswers[0].points).toBe(10);
  });

  test("submit-answer with incorrect answer scores 0 points", async () => {
    gameRow = { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 };
    storedQuestions.length = 0;
    storedAnswers.length = 0;
    broadcasts.length = 0;
    storedQuestions.push({
      id: "q1",
      question: "What is 2+2?",
      controlType: "single-select",
      options: [
        { id: "a", label: "3" },
        { id: "b", label: "4" },
      ],
      correctAnswers: ["b"],
      difficulty: "easy",
      round: 1,
      position: 0,
      points: 10,
    });

    await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.handleAction({
          action: "submit-answer",
          payload: { questionId: "q1", selectedOptionIds: ["a"] },
          userId: "u1",
        });
      }).pipe(Effect.provide(makeTestLayer())),
    );

    expect(storedAnswers).toHaveLength(1);
    expect(storedAnswers[0].isCorrect).toBe(false);
    expect(storedAnswers[0].points).toBe(0);
  });

  test("start action fails with not enough players", async () => {
    gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };

    const SinglePlayerRepo = Layer.succeed(PlayerRepository, {
      insert: (args) => Effect.succeed(args),
      findAll: () => Effect.succeed([{ userId: "u1", isAdmin: true, status: "ready" as const }]),
      findByUserId: () => Effect.succeed(undefined),
      updateStatus: (userId, status) => Effect.succeed({ userId, isAdmin: true, status }),
      remove: () => Effect.succeed(undefined as void),
    });

    const error = await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.handleAction({ action: "start", payload: {}, userId: "u1" });
      }).pipe(Effect.provide(makeTestLayer(SinglePlayerRepo)), Effect.flip),
    );

    expect(error._tag).toBe("GameError");
    expect(error.code).toBe("NOT_ENOUGH_PLAYERS");
  });

  test("start action fails when caller is not admin", async () => {
    gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };

    const error = await Effect.runPromise(
      Effect.gen(function* () {
        const engine = yield* GameEngine;
        return yield* engine.handleAction({ action: "start", payload: {}, userId: "u2" });
      }).pipe(Effect.provide(makeTestLayer()), Effect.flip),
    );

    expect(error._tag).toBe("GameError");
    expect(error.code).toBe("NOT_ADMIN");
  });
});
