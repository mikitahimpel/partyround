import { DatabaseError } from "../../core";
import { Context, Effect, Layer } from "effect";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import { eq } from "drizzle-orm";
import { quizQuestion, quizAnswer, quizTeam, questionHistory } from "@party-games/db/schema/quiz";
import type { QuizQuestion, QuizAnswer, QuizTeam } from "@party-games/schema";

export class QuizRepository extends Context.Tag("QuizRepository")<
  QuizRepository,
  {
    readonly insertQuestions: (
      questions: ReadonlyArray<{
        id: string;
        question: string;
        controlType: "single-select" | "multi-select" | "text-input";
        options: ReadonlyArray<{ readonly id: string; readonly label: string }>;
        correctAnswers: ReadonlyArray<string>;
        difficulty: "easy" | "medium" | "hard" | "mixed";
        explanation?: string;
        round: number;
        position: number;
        timeLimit?: number;
        points?: number;
        uiSpec?: Record<string, unknown>;
      }>,
    ) => Effect.Effect<void, DatabaseError>;

    readonly getQuestionsByRound: (
      round: number,
    ) => Effect.Effect<ReadonlyArray<QuizQuestion>, DatabaseError>;

    readonly createAnswer: (args: {
      questionId: string;
      userId: string;
      selectedOptionIds: string[];
      textAnswer?: string;
      answeredAt: number;
      isCorrect: boolean;
      points: number;
    }) => Effect.Effect<QuizAnswer, DatabaseError>;

    readonly getAnswersByQuestion: (
      questionId: string,
    ) => Effect.Effect<ReadonlyArray<QuizAnswer>, DatabaseError>;

    readonly createTeams: (
      teams: ReadonlyArray<{
        id: string;
        name: string;
        playerIds: string[];
      }>,
    ) => Effect.Effect<void, DatabaseError>;

    readonly getTeams: () => Effect.Effect<ReadonlyArray<QuizTeam>, DatabaseError>;

    readonly recordSeenQuestions: (
      userId: string,
      questionHashes: string[],
    ) => Effect.Effect<void, DatabaseError>;

    readonly getSeenQuestionHashes: (
      userId: string,
    ) => Effect.Effect<ReadonlyArray<string>, DatabaseError>;
  }
>() {}

const mapQuestion = (row: typeof quizQuestion.$inferSelect): QuizQuestion => ({
  id: row.id,
  question: row.question,
  controlType: row.controlType,
  options: row.options,
  correctAnswers: row.correctAnswers,
  difficulty: row.difficulty,
  round: row.round,
  position: row.position,
  ...(row.explanation != null && { explanation: row.explanation }),
  ...(row.timeLimit != null && { timeLimit: row.timeLimit }),
  ...(row.points != null && { points: row.points }),
});

const mapAnswer = (row: typeof quizAnswer.$inferSelect): QuizAnswer => ({
  questionId: row.questionId,
  userId: row.userId,
  selectedOptionIds: row.selectedOptionIds,
  ...(row.textAnswer != null && { textAnswer: row.textAnswer }),
  answeredAt: row.answeredAt,
  isCorrect: row.isCorrect,
  points: row.points,
});

const mapTeam = (row: typeof quizTeam.$inferSelect): QuizTeam => ({
  id: row.id,
  name: row.name,
  playerIds: row.playerIds,
});

export const QuizRepositoryLive = Layer.effect(
  QuizRepository,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle;

    return {
      insertQuestions: (questions) =>
        Effect.tryPromise({
          try: async () => {
            for (const q of questions) {
              await db.insert(quizQuestion).values({
                id: q.id,
                question: q.question,
                controlType: q.controlType,
                options: q.options.map((option) => ({ id: option.id, label: option.label })),
                correctAnswers: [...q.correctAnswers],
                difficulty: q.difficulty,
                explanation: q.explanation ?? null,
                round: q.round,
                position: q.position,
                timeLimit: q.timeLimit ?? null,
                points: q.points ?? 10,
                uiSpec: q.uiSpec ?? null,
              });
            }
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      getQuestionsByRound: (round) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(quizQuestion).where(eq(quizQuestion.round, round));
            return rows.map(mapQuestion);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      createAnswer: (args) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db
              .insert(quizAnswer)
              .values({
                questionId: args.questionId,
                userId: args.userId,
                selectedOptionIds: args.selectedOptionIds,
                textAnswer: args.textAnswer ?? null,
                answeredAt: args.answeredAt,
                isCorrect: args.isCorrect,
                points: args.points,
              })
              .returning();
            return mapAnswer(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      getAnswersByQuestion: (questionId) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db
              .select()
              .from(quizAnswer)
              .where(eq(quizAnswer.questionId, questionId));
            return rows.map(mapAnswer);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      createTeams: (teams) =>
        Effect.tryPromise({
          try: async () => {
            for (const t of teams) {
              await db.insert(quizTeam).values({
                id: t.id,
                name: t.name,
                playerIds: t.playerIds,
              });
            }
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      getTeams: () =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(quizTeam);
            return rows.map(mapTeam);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      recordSeenQuestions: (userId, questionHashes) =>
        Effect.tryPromise({
          try: async () => {
            const now = Date.now();
            for (const hash of questionHashes) {
              await db
                .insert(questionHistory)
                .values({
                  questionHash: hash,
                  userId,
                  seenAt: now,
                })
                .onConflictDoNothing();
            }
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      getSeenQuestionHashes: (userId) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db
              .select({ hash: questionHistory.questionHash })
              .from(questionHistory)
              .where(eq(questionHistory.userId, userId));
            return rows.map((r) => r.hash);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    };
  }),
);
