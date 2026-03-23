import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { QuizRepository, QuizRepositoryLive } from "./quiz-repository";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";

const storedQuestions: any[] = [];
const storedAnswers: any[] = [];

const MockDrizzle = Layer.succeed(SqliteDrizzle, {
  insert: () => ({
    values: (row: any) => ({
      returning: () => {
        const r = { ...row, id: row.id ?? crypto.randomUUID() };
        storedAnswers.push(r);
        return Promise.resolve([r]);
      },
      onConflictDoNothing: () => {
        return Promise.resolve();
      },
    }),
  }),
  select: (_fields?: any) => ({
    from: () => ({
      where: () => Promise.resolve([...storedQuestions]),
    }),
  }),
} as any);

const TestLayer = QuizRepositoryLive.pipe(Layer.provide(MockDrizzle));

describe("QuizRepository", () => {
  test("insertQuestions stores questions", async () => {
    storedQuestions.length = 0;

    // We mock insertQuestions at the drizzle level; the insert().values() chain is called
    // per question. We track via a custom mock that captures insert calls.
    let insertCount = 0;
    const TrackingDrizzle = Layer.succeed(SqliteDrizzle, {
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
    } as any);

    const layer = QuizRepositoryLive.pipe(Layer.provide(TrackingDrizzle));

    await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* QuizRepository;
        return yield* repo.insertQuestions([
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
      }).pipe(Effect.provide(layer)),
    );

    expect(insertCount).toBe(2);
  });

  test("getQuestionsByRound returns questions", async () => {
    storedQuestions.length = 0;
    storedQuestions.push(
      { id: "q1", question: "Q1", round: 1 },
      { id: "q2", question: "Q2", round: 1 },
    );

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* QuizRepository;
        return yield* repo.getQuestionsByRound(1);
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("q1");
  });

  test("createAnswer returns the created answer row", async () => {
    storedAnswers.length = 0;

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* QuizRepository;
        return yield* repo.createAnswer({
          questionId: "q1",
          userId: "u1",
          selectedOptionIds: ["b"],
          answeredAt: Date.now(),
          isCorrect: true,
          points: 10,
        });
      }).pipe(Effect.provide(TestLayer)),
    );

    expect(result.questionId).toBe("q1");
    expect(result.userId).toBe("u1");
    expect(result.isCorrect).toBe(true);
    expect(result.points).toBe(10);
  });
});
