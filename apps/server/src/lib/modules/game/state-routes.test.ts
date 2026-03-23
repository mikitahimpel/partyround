import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameService } from "./game-service";
import { PlayerService } from "./player-service";
import { RoleRepository } from "./role-repository";
import { QuizRepository } from "./quiz-repository";
import { getInitialState } from "./state-routes";

const mockGame = {
  round: 1,
  activeRound: 1,
  status: "playing" as const,
  mode: "who-am-i" as const,
};

const mockPlayers = [
  { userId: "u1", isAdmin: true, status: "connected" },
  { userId: "u2", isAdmin: false, status: "connected" },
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
  get: () => Effect.succeed(mockGame as any),
  create: () => Effect.succeed(mockGame as any),
  startRound: () => Effect.succeed(mockGame as any),
});

const MockPlayerService = Layer.succeed(PlayerService, {
  getAll: () => Effect.succeed(mockPlayers as any),
  join: () => Effect.succeed({} as any),
  leave: () => Effect.void,
  setStatus: () => Effect.succeed({} as any),
});

const MockRoleRepo = Layer.succeed(RoleRepository, {
  create: () => Effect.succeed({} as any),
  getAllByRound: () => Effect.succeed(mockRoles as any),
  getUnguessedByRound: () => Effect.succeed([]),
  getByUserAndRound: () => Effect.succeed(undefined),
  updateName: () => Effect.succeed(undefined),
  markAsGuessed: () => Effect.succeed({} as any),
});

const MockQuizRepo = Layer.succeed(QuizRepository, {
  insertQuestions: () => Effect.void,
  getQuestionsByRound: () => Effect.succeed([]),
  createAnswer: () => Effect.succeed({} as any),
  getAnswersByQuestion: () => Effect.succeed([]),
  createTeams: () => Effect.void,
  getTeams: () => Effect.succeed([]),
  recordSeenQuestions: () => Effect.void,
  getSeenQuestionHashes: () => Effect.succeed([]),
});

const TestLayer = Layer.mergeAll(MockGameService, MockPlayerService, MockRoleRepo, MockQuizRepo);

describe("getInitialState", () => {
  test("returns game, players, roles, and questions", async () => {
    const result = await Effect.runPromise(getInitialState.pipe(Effect.provide(TestLayer)));

    expect(result.game).toEqual(mockGame);
    expect(result.players).toEqual(mockPlayers);
    expect(result.roles).toEqual(mockRoles);
    expect(result.questions).toEqual([]);
  });

  test("returns null game when game service fails", async () => {
    const FailingGameService = Layer.succeed(GameService, {
      get: () => Effect.fail(new Error("no game") as any),
      create: () => Effect.succeed(mockGame as any),
      startRound: () => Effect.succeed(mockGame as any),
    });

    const layer = Layer.mergeAll(FailingGameService, MockPlayerService, MockRoleRepo, MockQuizRepo);

    const result = await Effect.runPromise(getInitialState.pipe(Effect.provide(layer)));

    expect(result.game).toBeNull();
    expect(result.roles).toEqual([]);
    expect(result.questions).toEqual([]);
  });
});
