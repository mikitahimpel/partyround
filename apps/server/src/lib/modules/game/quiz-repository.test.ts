import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { QuizRepository, QuizRepositoryLive } from "./quiz-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const makeMockDrizzle = (initialQuestions: any[] = []) => {
  const storedQuestions = [...initialQuestions];
  const storedAnswers: any[] = [];
  return {
    layer: Layer.sync(
      SqliteDrizzle,
      () =>
        ({
          insert: () => ({
            values: (row: any) => ({
              returning: () => {
                const r = { ...row, id: row.id ?? crypto.randomUUID() };
                storedAnswers.push(r);
                return Promise.resolve([r]);
              },
              onConflictDoNothing: () => Promise.resolve(),
            }),
          }),
          select: (_fields?: any) => ({
            from: () => ({
              where: () => Promise.resolve([...storedQuestions]),
            }),
          }),
        }) as any,
    ),
    storedQuestions,
    storedAnswers,
  };
};

describe("QuizRepository", () => {
  it("insertQuestions stores questions", () => {
    let insertCount = 0;
    const TrackingDrizzle = Layer.sync(
      SqliteDrizzle,
      () =>
        ({
          insert: () => ({
            values: () => {
              insertCount++;
              return Promise.resolve();
            },
          }),
          select: () => ({
            from: () => ({
              where: () => Promise.resolve([]),
            }),
          }),
        }) as any,
    );

    return Effect.gen(function* () {
      const repo = yield* QuizRepository;
      yield* repo.insertQuestions([
        {
          id: "q1",
          question: "What is 2+2?",
          controlType: "single-select",
          options: [{ id: "a", label: "4" }],
          correctAnswers: ["a"],
          difficulty: "easy",
          round: 1,
          position: 0,
        },
        {
          id: "q2",
          question: "Capital of France?",
          controlType: "single-select",
          options: [{ id: "b", label: "Paris" }],
          correctAnswers: ["b"],
          difficulty: "medium",
          round: 1,
          position: 1,
        },
      ]);
      expect(insertCount).toBe(2);
    }).pipe(
      Effect.provide(QuizRepositoryLive.pipe(Layer.provide(TrackingDrizzle))),
      Effect.runPromise,
    );
  });

  it("getQuestionsByRound returns questions", () => {
    const { layer } = makeMockDrizzle([
      { id: "q1", question: "Q1", round: 1 },
      { id: "q2", question: "Q2", round: 1 },
    ]);

    return Effect.gen(function* () {
      const repo = yield* QuizRepository;
      const result = yield* repo.getQuestionsByRound(1);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("q1");
    }).pipe(Effect.provide(QuizRepositoryLive.pipe(Layer.provide(layer))), Effect.runPromise);
  });

  it("createAnswer returns the created answer row", () => {
    const { layer } = makeMockDrizzle();

    return Effect.gen(function* () {
      const repo = yield* QuizRepository;
      const result = yield* repo.createAnswer({
        questionId: "q1",
        userId: "u1",
        selectedOptionIds: ["b"],
        answeredAt: Date.now(),
        isCorrect: true,
        points: 10,
      });
      expect(result.questionId).toBe("q1");
      expect(result.userId).toBe("u1");
      expect(result.isCorrect).toBe(true);
      expect(result.points).toBe(10);
    }).pipe(Effect.provide(QuizRepositoryLive.pipe(Layer.provide(layer))), Effect.runPromise);
  });
});
