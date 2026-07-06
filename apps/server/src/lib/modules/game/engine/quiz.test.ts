import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { GameEngine } from "@partyround/schema";
import { QuizEngineLive } from "./quiz";
import { GameServiceLive } from "../game-service";
import { GameRepository } from "../game-repository";
import { PlayerServiceLive } from "../player-service";
import { PlayerRepository } from "../player-repository";
import { QuizRepository } from "../quiz-repository";
import { WsBroadcast } from "../ws-broadcast";
import { UserNameLookup } from "../../user/user-service";

const MockUserNameLookup = Layer.succeed(UserNameLookup, {
  getName: (userId: string) => Effect.succeed(userId),
  getNames: (userIds: ReadonlyArray<string>) =>
    Effect.succeed(new Map(userIds.map((id) => [id, id] as const)) as ReadonlyMap<string, string>),
});

const makeTestLayer = (options?: {
  players?: any[];
  initialGame?: any;
  broadcastViewers?: Array<string | undefined>;
}) => {
  const broadcasts: any[] = [];
  const storedQuestions: any[] = [];
  const storedAnswers: any[] = [];
  const storedTeams: any[] = [];
  let gameRow = options?.initialGame ?? {
    id: 1,
    status: "waiting",
    activeRound: null,
    activeRolePosition: null,
  };

  const players = options?.players ?? [
    { userId: "u1", isAdmin: true, status: "ready" as const },
    { userId: "u2", isAdmin: false, status: "ready" as const },
  ];

  const MockGameRepo = Layer.sync(GameRepository, () => ({
    insert: () => Effect.succeed(gameRow),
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
    insert: (args: any) => Effect.succeed(args),
    findAll: () => Effect.succeed(players),
    findByUserId: () => Effect.succeed(undefined),
    updateStatus: (userId: string, status: "not-ready" | "ready" | "disconnected") =>
      Effect.succeed({ userId, isAdmin: false, status }),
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
      const row = { ...args, id: crypto.randomUUID() };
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
    broadcastPerUser: (makeMessage: any) => {
      for (const viewerUserId of options?.broadcastViewers ?? [undefined]) {
        const msg = makeMessage(viewerUserId);
        if (msg) broadcasts.push({ viewerUserId, ...msg });
      }
      return Effect.void;
    },
    send: () => Effect.void,
  }));

  const layer = QuizEngineLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        GameServiceLive.pipe(Layer.provide(MockGameRepo)),
        PlayerServiceLive.pipe(Layer.provide(Layer.mergeAll(MockPlayerRepo, MockUserNameLookup))),
        MockQuizRepo,
        MockBroadcast,
      ),
    ),
  );

  return { layer, broadcasts, storedQuestions, storedAnswers, storedTeams };
};

describe("Quiz Engine", () => {
  it("setup creates game in planning state", () => {
    const { layer, broadcasts } = makeTestLayer();

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.setup([
        { userId: "u1", isAdmin: true, status: "ready", displayName: "u1" },
        { userId: "u2", isAdmin: false, status: "ready", displayName: "u2" },
      ]);
      expect(result.game.status).toBe("planning");
      expect(result.game.activeRound).toBe(1);
      expect(broadcasts.length).toBeGreaterThan(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("load-questions action stores questions and broadcasts them", () => {
    const { layer, storedQuestions, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 },
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.handleAction({
        action: "load-questions",
        payload: { questions },
        userId: "u1",
      });
      expect(storedQuestions).toHaveLength(2);
      expect(storedQuestions[0].round).toBe(1);
      expect(storedQuestions[0].position).toBe(0);
      expect(storedQuestions[0].correctAnswers).toEqual(["b"]);
      expect(storedQuestions[1].position).toBe(1);
      expect(result.events).toHaveLength(2);
      expect(result.events[0].entity).toBe("question");
      expect(result.events[0].action).toBe("insert");
      expect(result.events[0].data).not.toHaveProperty("correctAnswers");

      const questionBroadcasts = broadcasts.filter((b: any) => b.entity === "question");
      expect(questionBroadcasts).toHaveLength(2);
      expect(questionBroadcasts[0].data).not.toHaveProperty("correctAnswers");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("configure-quiz action stores questions and starts the round", () => {
    const { layer, storedQuestions } = makeTestLayer({
      initialGame: { id: 1, status: "planning", activeRound: 1, activeRolePosition: null },
    });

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
    ];

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.handleAction({
        action: "configure-quiz",
        payload: { questions },
        userId: "u1",
      });

      expect(result.game.status).toBe("playing");
      expect(result.game.activeRolePosition).toBe(0);
      expect(storedQuestions).toHaveLength(1);
      expect(storedQuestions[0].round).toBe(1);
      expect(storedQuestions[0].position).toBe(0);
      expect(result.events.some((event) => event.entity === "game")).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("load-questions rejects stale actions outside planning", () => {
    const { layer, storedQuestions } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({
          action: "load-questions",
          payload: {
            questions: [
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
            ],
          },
          userId: "u1",
        })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("INVALID_GAME_PHASE");
      expect(storedQuestions).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("configure-quiz rejects stale actions outside planning", () => {
    const { layer, storedQuestions } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({
          action: "configure-quiz",
          payload: {
            questions: [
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
            ],
          },
          userId: "u1",
        })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("INVALID_GAME_PHASE");
      expect(storedQuestions).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("start-quiz rejects stale actions outside planning", () => {
    const { layer } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({ action: "start-quiz", payload: {}, userId: "u1" })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("INVALID_GAME_PHASE");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer with correct answer scores points", () => {
    const { layer, storedQuestions, storedAnswers } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["b"] },
        userId: "u1",
      });
      expect(storedAnswers).toHaveLength(1);
      expect(storedAnswers[0].isCorrect).toBe(true);
      expect(storedAnswers[0].points).toBe(10);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer with incorrect answer scores 0 points", () => {
    const { layer, storedQuestions, storedAnswers } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["a"] },
        userId: "u1",
      });
      expect(storedAnswers).toHaveLength(1);
      expect(storedAnswers[0].isCorrect).toBe(false);
      expect(storedAnswers[0].points).toBe(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer scores text-input answers from textAnswer when selectedOptionIds is empty", () => {
    const { layer, storedQuestions, storedAnswers } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    storedQuestions.push({
      id: "q1",
      question: "Capital of France?",
      controlType: "text-input",
      options: [],
      correctAnswers: ["paris"],
      difficulty: "easy",
      round: 1,
      position: 0,
      points: 10,
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: [], textAnswer: " Paris " },
        userId: "u1",
      });

      expect(storedAnswers).toHaveLength(1);
      expect(storedAnswers[0].selectedOptionIds).toEqual(["paris"]);
      expect(storedAnswers[0].textAnswer).toBe(" Paris ");
      expect(storedAnswers[0].isCorrect).toBe(true);
      expect(storedAnswers[0].points).toBe(10);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer scores legacy text-input answers from selectedOptionIds[0] when textAnswer is absent", () => {
    const { layer, storedQuestions, storedAnswers, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
      broadcastViewers: ["u1", "u2"],
    });

    storedQuestions.push({
      id: "q1",
      question: "Capital of France?",
      controlType: "text-input",
      options: [],
      correctAnswers: ["paris"],
      difficulty: "easy",
      round: 1,
      position: 0,
      points: 10,
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: [" Paris "] },
        userId: "u1",
      });

      const answerInserts = broadcasts.filter(
        (b: any) => b.entity === "answer" && b.action === "insert",
      );
      const ownInsert = answerInserts.find((b: any) => b.viewerUserId === "u1");
      const otherInsert = answerInserts.find((b: any) => b.viewerUserId === "u2");

      expect(storedAnswers).toHaveLength(1);
      expect(storedAnswers[0].selectedOptionIds).toEqual(["paris"]);
      expect(storedAnswers[0].textAnswer).toBe(" Paris ");
      expect(storedAnswers[0].isCorrect).toBe(true);
      expect(storedAnswers[0].points).toBe(10);
      expect(ownInsert?.data).toMatchObject({
        questionId: "q1",
        userId: "u1",
        selectedOptionIds: ["paris"],
        textAnswer: " Paris ",
      });
      expect(ownInsert?.data).not.toHaveProperty("isCorrect");
      expect(ownInsert?.data).not.toHaveProperty("points");
      expect(otherInsert?.data).toMatchObject({ questionId: "q1", userId: "u1" });
      expect(otherInsert?.data).not.toHaveProperty("selectedOptionIds");
      expect(otherInsert?.data).not.toHaveProperty("textAnswer");
      expect(otherInsert?.data).not.toHaveProperty("isCorrect");
      expect(otherInsert?.data).not.toHaveProperty("points");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer hides active answer details from other players", () => {
    const { layer, storedQuestions, storedAnswers, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
      broadcastViewers: ["u1", "u2"],
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["b"] },
        userId: "u1",
      });

      const answerInserts = broadcasts.filter(
        (b: any) => b.entity === "answer" && b.action === "insert",
      );
      const ownInsert = answerInserts.find((b: any) => b.viewerUserId === "u1");
      const otherInsert = answerInserts.find((b: any) => b.viewerUserId === "u2");

      expect(storedAnswers[0]).toMatchObject({ isCorrect: true, points: 10 });
      expect(ownInsert?.data).toMatchObject({
        questionId: "q1",
        userId: "u1",
        selectedOptionIds: ["b"],
      });
      expect(ownInsert?.data).not.toHaveProperty("isCorrect");
      expect(ownInsert?.data).not.toHaveProperty("points");
      expect(otherInsert?.data).toMatchObject({ questionId: "q1", userId: "u1" });
      expect(otherInsert?.data).not.toHaveProperty("selectedOptionIds");
      expect(otherInsert?.data).not.toHaveProperty("textAnswer");
      expect(otherInsert?.data).not.toHaveProperty("isCorrect");
      expect(otherInsert?.data).not.toHaveProperty("points");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer hides active textAnswer details from other players", () => {
    const { layer, storedQuestions, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
      broadcastViewers: ["u1", "u2"],
    });

    storedQuestions.push({
      id: "q1",
      question: "Capital of France?",
      controlType: "text-input",
      options: [],
      correctAnswers: ["paris"],
      difficulty: "easy",
      round: 1,
      position: 0,
      points: 10,
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: [], textAnswer: "Paris" },
        userId: "u1",
      });

      const answerInserts = broadcasts.filter(
        (b: any) => b.entity === "answer" && b.action === "insert",
      );
      const ownInsert = answerInserts.find((b: any) => b.viewerUserId === "u1");
      const otherInsert = answerInserts.find((b: any) => b.viewerUserId === "u2");

      expect(ownInsert?.data).toMatchObject({
        questionId: "q1",
        userId: "u1",
        selectedOptionIds: ["paris"],
        textAnswer: "Paris",
      });
      expect(ownInsert?.data).not.toHaveProperty("isCorrect");
      expect(ownInsert?.data).not.toHaveProperty("points");
      expect(otherInsert?.data).toMatchObject({ questionId: "q1", userId: "u1" });
      expect(otherInsert?.data).not.toHaveProperty("selectedOptionIds");
      expect(otherInsert?.data).not.toHaveProperty("textAnswer");
      expect(otherInsert?.data).not.toHaveProperty("isCorrect");
      expect(otherInsert?.data).not.toHaveProperty("points");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("reveals answer details to all players after the round ends", () => {
    const { layer, storedQuestions, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
      broadcastViewers: ["u1", "u2"],
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["b"] },
        userId: "u1",
      });
      const result = yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["a"] },
        userId: "u2",
      });

      const revealedToOther = broadcasts.find(
        (b: any) =>
          b.entity === "answer" &&
          b.action === "update" &&
          b.viewerUserId === "u2" &&
          b.data.userId === "u1",
      );

      expect(result.game.status).toBe("round-ended");
      expect(revealedToOther?.data).toMatchObject({
        questionId: "q1",
        userId: "u1",
        selectedOptionIds: ["b"],
        isCorrect: true,
        points: 10,
      });
      expect(result.events.some((event) => event.entity === "answer")).toBe(true);
      expect(result.events[0].data).toHaveProperty("isCorrect");
      expect(result.events[0].data).toHaveProperty("points");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer rejects a duplicate answer from the same player", () => {
    const { layer, storedQuestions, storedAnswers } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["b"] },
        userId: "u1",
      });

      const error = yield* engine
        .handleAction({
          action: "submit-answer",
          payload: { questionId: "q1", selectedOptionIds: ["a"] },
          userId: "u1",
        })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("ANSWER_ALREADY_SUBMITTED");
      expect(storedAnswers).toHaveLength(1);
      expect(storedAnswers[0].isCorrect).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer rejects answers outside the playing phase", () => {
    const { layer, storedQuestions, storedAnswers } = makeTestLayer({
      initialGame: { id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 },
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({
          action: "submit-answer",
          payload: { questionId: "q1", selectedOptionIds: ["b"] },
          userId: "u1",
        })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("INVALID_GAME_PHASE");
      expect(storedAnswers).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer rejects non-current questions in the active round", () => {
    const { layer, storedQuestions, storedAnswers } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    storedQuestions.push(
      {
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
      },
      {
        id: "q2",
        question: "Capital of France?",
        controlType: "single-select",
        options: [
          { id: "c", label: "Berlin" },
          { id: "d", label: "Paris" },
        ],
        correctAnswers: ["d"],
        difficulty: "medium",
        round: 1,
        position: 1,
        points: 10,
      },
    );

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({
          action: "submit-answer",
          payload: { questionId: "q2", selectedOptionIds: ["d"] },
          userId: "u1",
        })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("QUESTION_NOT_ACTIVE");
      expect(storedAnswers).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("start action fails with not enough players", () => {
    const { layer } = makeTestLayer({
      players: [{ userId: "u1", isAdmin: true, status: "ready" as const }],
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({ action: "start", payload: {}, userId: "u1" })
        .pipe(Effect.flip);
      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("NOT_ENOUGH_PLAYERS");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("start action fails when caller is not admin", () => {
    const { layer } = makeTestLayer();

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({ action: "start", payload: {}, userId: "u2" })
        .pipe(Effect.flip);
      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("NOT_ADMIN");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("start action rejects stale actions once the game has left waiting", () => {
    const { layer } = makeTestLayer({
      initialGame: { id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 },
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({ action: "start", payload: {}, userId: "u1" })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("INVALID_GAME_PHASE");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("next-round rejects phases before the round has ended", () => {
    const { layer } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({ action: "next-round", payload: {}, userId: "u1" })
        .pipe(Effect.flip);
      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("INVALID_GAME_PHASE");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("next-round starts a new planning round after round-ended", () => {
    const { layer } = makeTestLayer({
      initialGame: { id: 1, status: "round-ended", activeRound: 1, activeRolePosition: 0 },
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.handleAction({
        action: "next-round",
        payload: {},
        userId: "u1",
      });
      expect(result.game.status).toBe("planning");
      expect(result.game.activeRound).toBe(2);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("create-teams action stores teams and broadcasts them", () => {
    const { layer, storedTeams, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "planning", activeRound: 1, activeRolePosition: 0 },
    });

    const teams = [
      { id: "t1", name: "Team Alpha", playerIds: ["u1"] },
      { id: "t2", name: "Team Beta", playerIds: ["u2"] },
    ];

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.handleAction({
        action: "create-teams",
        payload: { teams },
        userId: "u1",
      });
      expect(storedTeams).toHaveLength(2);
      expect(storedTeams[0].name).toBe("Team Alpha");
      expect(storedTeams[1].name).toBe("Team Beta");
      expect(result.events).toHaveLength(2);
      expect(result.events[0].entity).toBe("team");
      expect(result.events[0].action).toBe("insert");
      expect(broadcasts.some((b: any) => b.entity === "team")).toBe(true);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("create-teams rejects stale actions outside planning", () => {
    const { layer, storedTeams, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    const teams = [
      { id: "t1", name: "Team Alpha", playerIds: ["u1"] },
      { id: "t2", name: "Team Beta", playerIds: ["u2"] },
    ];

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const error = yield* engine
        .handleAction({
          action: "create-teams",
          payload: { teams },
          userId: "u1",
        })
        .pipe(Effect.flip);

      expect(error._tag).toBe("GameError");
      expect(error.code).toBe("INVALID_GAME_PHASE");
      expect(storedTeams).toHaveLength(0);
      expect(broadcasts.some((b: any) => b.entity === "team")).toBe(false);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer treats a disconnected phantom as inactive so the round advances at the real count", () => {
    const { layer, storedQuestions, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
      players: [
        { userId: "u1", isAdmin: true, status: "ready" as const },
        { userId: "u2", isAdmin: false, status: "ready" as const },
        { userId: "u3", isAdmin: false, status: "ready" as const },
        { userId: "u4", isAdmin: false, status: "ready" as const },
        { userId: "ghost", isAdmin: false, status: "disconnected" as const },
      ],
    });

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      for (const userId of ["u1", "u2", "u3", "u4"]) {
        yield* engine.handleAction({
          action: "submit-answer",
          payload: { questionId: "q1", selectedOptionIds: ["b"] },
          userId,
        });
      }

      const gameUpdates = broadcasts.filter(
        (b: any) => b.entity === "game" && b.action === "update",
      );
      const lastGame = gameUpdates.at(-1)?.data;
      expect(lastGame?.status).toBe("round-ended");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("start ignores a disconnected phantom player when checking readiness", () => {
    const { layer } = makeTestLayer({
      players: [
        { userId: "u1", isAdmin: true, status: "ready" as const },
        { userId: "u2", isAdmin: false, status: "ready" as const },
        { userId: "ghost", isAdmin: false, status: "disconnected" as const },
      ],
    });

    return Effect.gen(function* () {
      const engine = yield* GameEngine;
      const result = yield* engine.handleAction({
        action: "start",
        payload: {},
        userId: "u1",
      });
      expect(result.game.status).toBe("planning");
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("submit-answer calculates team scores at round end", () => {
    const { layer, storedQuestions, storedTeams, broadcasts } = makeTestLayer({
      initialGame: { id: 1, status: "playing", activeRound: 1, activeRolePosition: 0 },
    });

    storedTeams.push(
      { id: "t1", name: "Team Alpha", playerIds: ["u1"] },
      { id: "t2", name: "Team Beta", playerIds: ["u2"] },
    );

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

    return Effect.gen(function* () {
      const engine = yield* GameEngine;

      // First player answers correctly
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["b"] },
        userId: "u1",
      });

      // Second player answers incorrectly (triggers round end with 1 question)
      yield* engine.handleAction({
        action: "submit-answer",
        payload: { questionId: "q1", selectedOptionIds: ["a"] },
        userId: "u2",
      });

      const teamScoreBroadcast = broadcasts.find((b: any) => b.entity === "teamScores");
      expect(teamScoreBroadcast).toBeDefined();
      expect(teamScoreBroadcast.data).toHaveLength(2);

      const alphaScore = teamScoreBroadcast.data.find((t: any) => t.teamId === "t1");
      const betaScore = teamScoreBroadcast.data.find((t: any) => t.teamId === "t2");
      expect(alphaScore.score).toBe(10);
      expect(betaScore.score).toBe(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});
