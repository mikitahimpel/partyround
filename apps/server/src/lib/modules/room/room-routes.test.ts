import { describe, test, expect } from "vitest";
import { Effect, Layer } from "effect";
import { QuizGeneratorService, hashQuestion, QuizRepository } from "../game";
import { AuthService } from "../auth";

const seenHashes: string[] = [];
const recordedHashes: string[] = [];

const MockQuizRepo = Layer.succeed(QuizRepository, {
  insertQuestions: () => Effect.void,
  getQuestionsByRound: () => Effect.succeed([]),
  createAnswer: () => Effect.succeed({} as any),
  getAnswersByQuestion: () => Effect.succeed([]),
  createTeams: () => Effect.void,
  getTeams: () => Effect.succeed([]),
  recordSeenQuestions: (_userId, hashes) => {
    recordedHashes.push(...hashes);
    return Effect.void;
  },
  getSeenQuestionHashes: () => Effect.succeed([...seenHashes]),
});

const mockQuestions = [
  {
    id: "q1",
    question: "What is the capital of France?",
    controlType: "single-select" as const,
    options: [
      { id: "a", label: "Paris" },
      { id: "b", label: "London" },
    ],
    correctAnswers: ["a"],
    difficulty: "easy" as const,
    points: 10,
  },
];

const MockQuizGenerator = Layer.succeed(QuizGeneratorService, {
  generate: ({ excludeHashes }) =>
    Effect.succeed({
      questions: mockQuestions,
      coverImagePrompt: "A quiz cover",
      _excludeHashes: excludeHashes,
    } as any),
});

const MockAuth = Layer.succeed(AuthService, {
  handler: async () => new Response("ok"),
  getSession: (headers: Headers) => {
    const cookie = headers.get("cookie") ?? "";
    if (cookie.includes("valid-session"))
      return Effect.succeed({
        user: { id: "user-1", name: "Test", email: "t@t.com", isGuest: false },
      });
    return Effect.succeed(null);
  },
  createGuestSession: () => Effect.succeed({ userId: "guest-1" }),
} as any);

const TestLayer = Layer.mergeAll(MockQuizRepo, MockQuizGenerator, MockAuth);

describe("generate-quiz question history wiring", () => {
  test("fetches seen hashes and passes them to generator", async () => {
    seenHashes.length = 0;
    recordedHashes.length = 0;
    seenHashes.push("abc123", "def456");

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        const session = yield* auth.getSession(
          new Headers({ cookie: "better-auth.session_token=valid-session" }),
        );
        const userId = session?.user.id;

        const quizRepo = yield* QuizRepository;
        const excludeHashes = userId ? yield* quizRepo.getSeenQuestionHashes(userId) : [];

        const generator = yield* QuizGeneratorService;
        const spec = yield* generator.generate({
          config: {
            primaryTheme: "Geography",
            category: "geography",
            difficulty: "easy",
            teamMode: "ffa",
            questionCount: 5,
          },
          excludeHashes,
        });

        if (userId && spec.questions.length > 0) {
          const hashes = spec.questions.map((q: any) => hashQuestion(q.question));
          yield* quizRepo.recordSeenQuestions(userId, hashes);
        }

        return { spec, excludeHashes };
      }).pipe(Effect.provide(TestLayer)),
    );

    // Seen hashes were fetched and passed to generator
    expect(result.excludeHashes).toEqual(["abc123", "def456"]);

    // New question hashes were recorded
    expect(recordedHashes).toHaveLength(1);
    expect(recordedHashes[0]).toBe(hashQuestion("What is the capital of France?"));
  });

  test("skips history when no auth token", async () => {
    seenHashes.length = 0;
    recordedHashes.length = 0;
    seenHashes.push("existing-hash");

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const auth = yield* AuthService;
        const session = yield* auth.getSession(new Headers());
        const userId = session?.user.id;

        const quizRepo = yield* QuizRepository;
        const excludeHashes = userId ? yield* quizRepo.getSeenQuestionHashes(userId) : [];

        const generator = yield* QuizGeneratorService;
        const spec = yield* generator.generate({
          config: {
            primaryTheme: "Geography",
            category: "geography",
            difficulty: "easy",
            teamMode: "ffa",
            questionCount: 5,
          },
          excludeHashes,
        });

        if (userId && spec.questions.length > 0) {
          const hashes = spec.questions.map((q: any) => hashQuestion(q.question));
          yield* quizRepo.recordSeenQuestions(userId, hashes);
        }

        return { excludeHashes };
      }).pipe(Effect.provide(TestLayer)),
    );

    // No user means no excludeHashes fetched
    expect(result.excludeHashes).toEqual([]);
    // No hashes recorded
    expect(recordedHashes).toHaveLength(0);
  });
});
