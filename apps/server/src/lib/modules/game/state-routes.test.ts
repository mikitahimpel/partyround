import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameService } from "./game-service";
import { PlayerService } from "./player-service";
import { RoleRepository } from "./role-repository";
import { QuizRepository } from "./quiz-repository";
import { getInitialState, getInitialStateForUser } from "./state-routes";
import { DatabaseError } from "../../../lib/core";

const mockGame = {
  activeRound: 1,
  status: "playing" as const,
  activeRolePosition: 0,
};

const mockPlayers = [
  { userId: "u1", isAdmin: true, status: "ready" as const, displayName: "Quiz Host" },
  { userId: "u2", isAdmin: false, status: "ready" as const, displayName: "Alice" },
];

const mockRoles = [
  {
    createdBy: "u1",
    createdTo: "u2",
    name: "Einstein",
    round: 1,
    position: 0,
    isGuessed: false,
  },
];

const MockGameService = Layer.succeed(GameService, {
  get: () => Effect.succeed(mockGame),
  create: () => Effect.succeed(mockGame),
  getStarted: () =>
    Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
  updateStatus: () => Effect.succeed(mockGame),
  updateActiveRound: () =>
    Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
  updateActiveRolePosition: () =>
    Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
});

const MockPlayerService = Layer.succeed(PlayerService, {
  getAll: () => Effect.succeed(mockPlayers),
  create: (args) =>
    Effect.succeed({
      userId: args.userId,
      isAdmin: args.isAdmin,
      status: "not-ready" as const,
      displayName: args.userId,
    }),
  getByUserId: () => Effect.succeed(undefined),
  updateStatus: (args) =>
    Effect.succeed({
      userId: args.userId,
      isAdmin: false,
      status: args.status,
      displayName: args.userId,
    }),
  remove: () => Effect.void,
});

const MockRoleRepo = Layer.succeed(RoleRepository, {
  create: () => Effect.succeed(mockRoles[0]),
  getAllByRound: () => Effect.succeed(mockRoles),
  getUnguessedByRound: () => Effect.succeed([]),
  getByUserAndRound: () => Effect.succeed(undefined),
  updateName: () => Effect.succeed(undefined),
  markAsGuessed: () => Effect.succeed(mockRoles[0]),
});

const MockQuizRepo = Layer.succeed(QuizRepository, {
  insertQuestions: () => Effect.void,
  getQuestionsByRound: () => Effect.succeed([]),
  createAnswer: () =>
    Effect.succeed({
      questionId: "q1",
      userId: "u1",
      selectedOptionIds: [],
      answeredAt: 0,
      isCorrect: false,
      points: 0,
    }),
  getAnswersByQuestion: () => Effect.succeed([]),
  createTeams: () => Effect.void,
  getTeams: () => Effect.succeed([]),
  recordSeenQuestions: () => Effect.void,
  getSeenQuestionHashes: () => Effect.succeed([]),
});

const TestLayer = Layer.mergeAll(MockGameService, MockPlayerService, MockRoleRepo, MockQuizRepo);

describe("getInitialState", () => {
  it("returns game, players, roles, questions, answers, and teams", () =>
    Effect.gen(function* () {
      const result = yield* getInitialStateForUser("u1");
      expect(result.game).toEqual(mockGame);
      expect(result.players).toEqual(mockPlayers);
      expect(result.roles).toEqual(mockRoles);
      expect(result.questions).toEqual([]);
      expect(result.answers).toEqual([]);
      expect(result.teams).toEqual([]);
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("returns null game when game service fails", () => {
    const FailingGameService = Layer.succeed(GameService, {
      get: () => Effect.fail(new DatabaseError({ message: "no game" })),
      create: () => Effect.succeed(mockGame),
      getStarted: () => Effect.fail(new DatabaseError({ message: "no game" })),
      updateStatus: () => Effect.succeed(mockGame),
      updateActiveRound: () =>
        Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
      updateActiveRolePosition: () =>
        Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
    });

    const layer = Layer.mergeAll(FailingGameService, MockPlayerService, MockRoleRepo, MockQuizRepo);

    return Effect.gen(function* () {
      const result = yield* getInitialState;
      expect(result.game).toBeNull();
      expect(result.roles).toEqual([]);
      expect(result.questions).toEqual([]);
      expect(result.answers).toEqual([]);
      expect(result.teams).toEqual([]);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("excludes disconnected players so they do not appear in the scoreboard", () => {
    const playersWithGhost = [
      { userId: "u1", isAdmin: true, status: "ready" as const, displayName: "Quiz Host" },
      { userId: "u2", isAdmin: false, status: "ready" as const, displayName: "Alice" },
      { userId: "u3", isAdmin: false, status: "ready" as const, displayName: "Bob" },
      { userId: "u4", isAdmin: false, status: "ready" as const, displayName: "Charlie" },
      { userId: "ghost", isAdmin: false, status: "disconnected" as const, displayName: "Ghost" },
    ];

    const PlayerServiceWithGhost = Layer.succeed(PlayerService, {
      getAll: () => Effect.succeed(playersWithGhost),
      create: (args) =>
        Effect.succeed({
          userId: args.userId,
          isAdmin: args.isAdmin,
          status: "not-ready" as const,
          displayName: args.userId,
        }),
      getByUserId: () => Effect.succeed(undefined),
      updateStatus: (args) =>
        Effect.succeed({
          userId: args.userId,
          isAdmin: false,
          status: args.status,
          displayName: args.userId,
        }),
      remove: () => Effect.void,
    });

    const layer = Layer.mergeAll(
      MockGameService,
      PlayerServiceWithGhost,
      MockRoleRepo,
      MockQuizRepo,
    );

    return Effect.gen(function* () {
      const result = yield* getInitialState;
      expect(result.players).toHaveLength(4);
      expect(result.players.map((p) => p.userId)).not.toContain("ghost");
      expect(result.players.every((p) => p.status !== "disconnected")).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("hides role names from the player assigned to guess them in initial state", () =>
    Effect.gen(function* () {
      const result = yield* getInitialStateForUser("u2");
      expect(result.roles).toEqual([{ ...mockRoles[0], name: null }]);
    }).pipe(Effect.provide(TestLayer), Effect.runPromise));

  it("omits quiz correctAnswers and hides active answer scoring from initial state", () => {
    const question = {
      id: "q1",
      question: "What is 2+2?",
      controlType: "single-select" as const,
      options: [
        { id: "a", label: "3" },
        { id: "b", label: "4" },
      ],
      correctAnswers: ["b"],
      difficulty: "easy" as const,
      round: 1,
      position: 0,
      points: 10,
    };

    const QuizRepoWithQuestion = Layer.succeed(QuizRepository, {
      insertQuestions: () => Effect.void,
      getQuestionsByRound: () => Effect.succeed([question]),
      createAnswer: () =>
        Effect.succeed({
          questionId: "q1",
          userId: "u1",
          selectedOptionIds: ["b"],
          answeredAt: 0,
          isCorrect: true,
          points: 10,
        }),
      getAnswersByQuestion: () =>
        Effect.succeed([
          {
            questionId: "q1",
            userId: "u1",
            selectedOptionIds: ["b"],
            answeredAt: 0,
            isCorrect: true,
            points: 10,
          },
        ]),
      createTeams: () => Effect.void,
      getTeams: () => Effect.succeed([]),
      recordSeenQuestions: () => Effect.void,
      getSeenQuestionHashes: () => Effect.succeed([]),
    });

    const layer = Layer.mergeAll(
      MockGameService,
      MockPlayerService,
      MockRoleRepo,
      QuizRepoWithQuestion,
    );

    return Effect.gen(function* () {
      const ownResult = yield* getInitialStateForUser("u1");
      const otherResult = yield* getInitialStateForUser("u2");

      expect(ownResult.questions).toHaveLength(1);
      expect(ownResult.questions[0]).not.toHaveProperty("correctAnswers");
      expect(ownResult.answers).toHaveLength(1);
      expect(ownResult.answers[0]).toMatchObject({
        questionId: "q1",
        userId: "u1",
        selectedOptionIds: ["b"],
      });
      expect(ownResult.answers[0]).not.toHaveProperty("isCorrect");
      expect(ownResult.answers[0]).not.toHaveProperty("points");
      expect(otherResult.answers[0]).toMatchObject({ questionId: "q1", userId: "u1" });
      expect(otherResult.answers[0]).not.toHaveProperty("selectedOptionIds");
      expect(otherResult.answers[0]).not.toHaveProperty("textAnswer");
      expect(otherResult.answers[0]).not.toHaveProperty("isCorrect");
      expect(otherResult.answers[0]).not.toHaveProperty("points");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it.each(["round-ended", "finished"] as const)(
    "reveals quiz answer details from initial state after %s",
    (status) => {
      const question = {
        id: "q1",
        question: "What is 2+2?",
        controlType: "single-select" as const,
        options: [
          { id: "a", label: "3" },
          { id: "b", label: "4" },
        ],
        correctAnswers: ["b"],
        difficulty: "easy" as const,
        round: 1,
        position: 0,
        points: 10,
      };

      const RevealedGameService = Layer.succeed(GameService, {
        get: () =>
          Effect.succeed({
            activeRound: 1,
            status,
            activeRolePosition: 0,
          }),
        create: () => Effect.succeed(mockGame),
        getStarted: () => Effect.succeed({ status, activeRound: 1, activeRolePosition: 0 }),
        updateStatus: () => Effect.succeed(mockGame),
        updateActiveRound: () =>
          Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
        updateActiveRolePosition: () =>
          Effect.succeed({ status: "playing" as const, activeRound: 1, activeRolePosition: 0 }),
      });

      const QuizRepoWithQuestion = Layer.succeed(QuizRepository, {
        insertQuestions: () => Effect.void,
        getQuestionsByRound: () => Effect.succeed([question]),
        createAnswer: () =>
          Effect.succeed({
            questionId: "q1",
            userId: "u1",
            selectedOptionIds: ["b"],
            answeredAt: 0,
            isCorrect: true,
            points: 10,
          }),
        getAnswersByQuestion: () =>
          Effect.succeed([
            {
              questionId: "q1",
              userId: "u1",
              selectedOptionIds: ["b"],
              answeredAt: 0,
              isCorrect: true,
              points: 10,
            },
          ]),
        createTeams: () => Effect.void,
        getTeams: () => Effect.succeed([]),
        recordSeenQuestions: () => Effect.void,
        getSeenQuestionHashes: () => Effect.succeed([]),
      });

      const layer = Layer.mergeAll(
        RevealedGameService,
        MockPlayerService,
        MockRoleRepo,
        QuizRepoWithQuestion,
      );

      return Effect.gen(function* () {
        const result = yield* getInitialStateForUser("u2");
        expect(result.answers).toHaveLength(1);
        expect(result.answers[0]).toMatchObject({
          questionId: "q1",
          userId: "u1",
          selectedOptionIds: ["b"],
          isCorrect: true,
          points: 10,
        });
      }).pipe(Effect.provide(layer), Effect.runPromise);
    },
  );
});
