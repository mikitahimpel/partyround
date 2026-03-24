import { describe, it, expect } from "vitest";
import { Effect, Layer } from "effect";
import { QuizGeneratorService, hashQuestion, QuizRepository } from "../game";
import { AuthService } from "../auth";

const makeTestLayer = (initialSeenHashes: string[] = []) => {
  const recordedHashes: string[] = [];
  const seenHashes = [...initialSeenHashes];

  const MockQuizRepo = Layer.sync(QuizRepository, () => ({
    insertQuestions: () => Effect.void,
    getQuestionsByRound: () => Effect.succeed([]),
    createAnswer: () => Effect.succeed({} as any),
    getAnswersByQuestion: () => Effect.succeed([]),
    createTeams: () => Effect.void,
    getTeams: () => Effect.succeed([]),
    recordSeenQuestions: (_userId: string, hashes: string[]) => {
      recordedHashes.push(...hashes);
      return Effect.void;
    },
    getSeenQuestionHashes: () => Effect.succeed([...seenHashes]),
  }));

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
    generate: ({ excludeHashes }: any) =>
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

  return {
    layer: Layer.mergeAll(MockQuizRepo, MockQuizGenerator, MockAuth),
    recordedHashes,
  };
};

describe("generate-quiz question history wiring", () => {
  it("fetches seen hashes and passes them to generator", () => {
    const { layer, recordedHashes } = makeTestLayer(["abc123", "def456"]);

    return Effect.gen(function* () {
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

      expect(excludeHashes).toEqual(["abc123", "def456"]);
      expect(recordedHashes).toHaveLength(1);
      expect(recordedHashes[0]).toBe(hashQuestion("What is the capital of France?"));
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("skips history when no auth token", () => {
    const { layer, recordedHashes } = makeTestLayer(["existing-hash"]);

    return Effect.gen(function* () {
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

      expect(excludeHashes).toEqual([]);
      expect(recordedHashes).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});
