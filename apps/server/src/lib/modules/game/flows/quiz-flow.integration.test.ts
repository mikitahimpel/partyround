import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import {
  GameRepository,
  GameServiceLive,
  PlayerRepository,
  PlayerServiceLive,
  QuizEngineLive,
  QuizRepository,
  WsBroadcast,
  handleConnect,
  handleWsMessage,
} from "..";
import { UserNameLookup } from "../../user/user-service";

const MockUserNameLookup = Layer.succeed(UserNameLookup, {
  getName: (userId: string) => Effect.succeed(userId),
  getNames: (userIds: ReadonlyArray<string>) =>
    Effect.succeed(new Map(userIds.map((id) => [id, id] as const)) as ReadonlyMap<string, string>),
});

const sampleQuestions = () => [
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
    difficulty: "easy" as const,
  },
];

const makeTestLayer = () => {
  let gameRow: any = undefined;
  const playerRows: any[] = [];
  const storedQuestions: any[] = [];
  const storedAnswers: any[] = [];
  const storedTeams: any[] = [];
  const broadcasts: any[] = [];

  const MockGameRepo = Layer.sync(GameRepository, () => ({
    insert: () => {
      gameRow = { id: 1, status: "waiting", activeRound: null, activeRolePosition: null };
      return Effect.succeed(gameRow);
    },
    findFirst: () => Effect.succeed(gameRow),
    updateStatus: (status: any) => {
      gameRow = { ...gameRow, status };
      return Effect.succeed(gameRow);
    },
    updateActiveRound: ({ activeRound, status }: any) => {
      gameRow = { ...gameRow, activeRound, status };
      return Effect.succeed(gameRow);
    },
    updateActiveRolePosition: (position: any) => {
      gameRow = { ...gameRow, activeRolePosition: position };
      return Effect.succeed(gameRow);
    },
  }));

  const MockPlayerRepo = Layer.sync(PlayerRepository, () => ({
    insert: (args: any) => {
      playerRows.push(args);
      return Effect.succeed(args);
    },
    findAll: () => Effect.succeed([...playerRows]),
    findByUserId: (userId: string) => Effect.succeed(playerRows.find((p) => p.userId === userId)),
    updateStatus: (userId: string, status: string) => {
      const idx = playerRows.findIndex((p) => p.userId === userId);
      if (idx >= 0) playerRows[idx] = { ...playerRows[idx], status };
      return Effect.succeed(playerRows[idx]);
    },
    remove: () => Effect.succeed(undefined as void),
  }));

  const MockQuizRepo = Layer.sync(QuizRepository, () => ({
    insertQuestions: (questions: ReadonlyArray<any>) => {
      storedQuestions.push(...questions);
      return Effect.void;
    },
    getQuestionsByRound: (round: number) =>
      Effect.succeed(storedQuestions.filter((q) => q.round === round)),
    createAnswer: (args: any) => {
      const row = { ...args, id: `${args.questionId}:${args.userId}` };
      storedAnswers.push(row);
      return Effect.succeed(row as any);
    },
    getAnswersByQuestion: (questionId: string) =>
      Effect.succeed(storedAnswers.filter((a) => a.questionId === questionId)),
    createTeams: (teams: ReadonlyArray<any>) => {
      storedTeams.push(...teams);
      return Effect.void;
    },
    getTeams: () => Effect.succeed(storedTeams as any),
    recordSeenQuestions: () => Effect.void,
    getSeenQuestionHashes: () => Effect.succeed([]),
  }));

  const MockBroadcast = Layer.sync(WsBroadcast, () => ({
    broadcast: (msg: any) => {
      broadcasts.push(msg);
      return Effect.void;
    },
    send: () => Effect.void,
  }));

  const playerServiceLayer = PlayerServiceLive.pipe(
    Layer.provide(Layer.mergeAll(MockPlayerRepo, MockUserNameLookup)),
  );

  const layer = Layer.mergeAll(
    QuizEngineLive.pipe(
      Layer.provide(
        Layer.mergeAll(
          GameServiceLive.pipe(Layer.provide(MockGameRepo)),
          playerServiceLayer,
          MockQuizRepo,
          MockBroadcast,
        ),
      ),
    ),
    GameServiceLive.pipe(Layer.provide(MockGameRepo)),
    playerServiceLayer,
    MockBroadcast,
  );

  return {
    layer,
    getGameRow: () => gameRow,
    playerRows,
    storedQuestions,
    storedAnswers,
    storedTeams,
    broadcasts,
  };
};

const readyMsg = JSON.stringify({ type: "action", action: "ready", payload: {} });
const startMsg = JSON.stringify({ type: "action", action: "start", payload: {} });

const configureMsg = (questions: ReadonlyArray<unknown>) =>
  JSON.stringify({ type: "action", action: "configure-quiz", payload: { questions } });
const answerMsg = (questionId: string, optionId: string) =>
  JSON.stringify({
    type: "action",
    action: "submit-answer",
    payload: { questionId, selectedOptionIds: [optionId] },
  });
const teamsMsg = (teams: ReadonlyArray<unknown>) =>
  JSON.stringify({ type: "action", action: "create-teams", payload: { teams } });

describe("Quiz flow: connect → start → configure → answer → finish (FFA)", () => {
  it("two players connect, both ready, admin configures, both answer all questions, game lands in round-ended", () => {
    const { layer, getGameRow, storedQuestions, storedAnswers, broadcasts } = makeTestLayer();
    const questions = sampleQuestions();

    return Effect.gen(function* () {
      // Connect host + attendee
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");

      // Both ready
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);

      // Host starts the game — quiz engine pushes to "planning"
      yield* handleWsMessage("admin-1", startMsg);
      expect(getGameRow().status).toBe("planning");

      // Host configures the quiz — should push to "playing" with questions loaded
      yield* handleWsMessage("admin-1", configureMsg(questions));
      expect(getGameRow().status).toBe("playing");
      expect(storedQuestions).toHaveLength(2);
      expect(getGameRow().activeRolePosition).toBe(0);

      // Both players answer q1 correctly
      yield* handleWsMessage("admin-1", answerMsg("q1", "b"));
      yield* handleWsMessage("player-2", answerMsg("q1", "b"));

      // After both answer q1, engine advances to position 1
      expect(getGameRow().activeRolePosition).toBe(1);

      // Both players answer q2 correctly
      yield* handleWsMessage("admin-1", answerMsg("q2", "d"));
      yield* handleWsMessage("player-2", answerMsg("q2", "d"));

      // After all questions answered, game enters round-ended
      expect(getGameRow().status).toBe("round-ended");
      expect(storedAnswers).toHaveLength(4);
      expect(storedAnswers.every((a) => a.isCorrect)).toBe(true);

      // Broadcasts should include game updates and answer inserts
      const answerInserts = broadcasts.filter(
        (b) => b.entity === "answer" && b.action === "insert",
      );
      expect(answerInserts).toHaveLength(4);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("incorrect answer scores 0 and does not advance until both players answer", () => {
    const { layer, getGameRow, storedAnswers } = makeTestLayer();
    const questions = sampleQuestions().slice(0, 1);

    return Effect.gen(function* () {
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);
      yield* handleWsMessage("admin-1", startMsg);
      yield* handleWsMessage("admin-1", configureMsg(questions));

      // First player answers wrong
      yield* handleWsMessage("admin-1", answerMsg("q1", "a"));
      // Round shouldn't end yet — second player hasn't answered
      expect(getGameRow().status).toBe("playing");

      // Second player answers correctly
      yield* handleWsMessage("player-2", answerMsg("q1", "b"));
      // Only one question — round ends now
      expect(getGameRow().status).toBe("round-ended");
      expect(storedAnswers).toHaveLength(2);
      expect(storedAnswers.find((a) => a.userId === "admin-1")!.points).toBe(0);
      expect(storedAnswers.find((a) => a.userId === "player-2")!.points).toBeGreaterThan(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submitting twice for the same question fails", () => {
    const { layer } = makeTestLayer();
    const questions = sampleQuestions().slice(0, 1);

    return Effect.gen(function* () {
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);
      yield* handleWsMessage("admin-1", startMsg);
      yield* handleWsMessage("admin-1", configureMsg(questions));

      yield* handleWsMessage("admin-1", answerMsg("q1", "b"));
      const result = (yield* handleWsMessage("admin-1", answerMsg("q1", "a"))) as any;

      expect(result.type).toBe("error");
      expect(result.code).toBe("ANSWER_ALREADY_SUBMITTED");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});

describe("Quiz flow: team mode", () => {
  it("creating teams broadcasts inserts and persists in repo", () => {
    const { layer, storedTeams, broadcasts } = makeTestLayer();
    const teams = [
      { id: "team-1", name: "Red", playerIds: ["admin-1"] },
      { id: "team-2", name: "Blue", playerIds: ["player-2"] },
    ];

    return Effect.gen(function* () {
      yield* handleConnect("admin-1", "admin-1");
      yield* handleConnect("player-2", "admin-1");
      yield* handleWsMessage("admin-1", readyMsg);
      yield* handleWsMessage("player-2", readyMsg);
      yield* handleWsMessage("admin-1", startMsg);

      yield* handleWsMessage("admin-1", teamsMsg(teams));

      expect(storedTeams).toHaveLength(2);
      const teamInserts = broadcasts.filter((b) => b.entity === "team" && b.action === "insert");
      expect(teamInserts).toHaveLength(2);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});
