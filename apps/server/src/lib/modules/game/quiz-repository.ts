import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { eq } from "drizzle-orm";
import { quizQuestion, quizAnswer, quizTeam, questionHistory } from "@partyround/db/schema/quiz";
import type { QuizQuestion, QuizAnswer, QuizTeam } from "@partyround/schema";

const DEFAULT_QUESTION_POINTS = 10;

export type QuizQuestionInsert = {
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
};

export type QuizAnswerInsert = {
  questionId: string;
  userId: string;
  selectedOptionIds: string[];
  textAnswer?: string;
  answeredAt: number;
  isCorrect: boolean;
  points: number;
};

export type QuizTeamInsert = {
  id: string;
  name: string;
  playerIds: string[];
};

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

const toQuestionRow = (question: QuizQuestionInsert): typeof quizQuestion.$inferInsert => ({
  id: question.id,
  question: question.question,
  controlType: question.controlType,
  options: question.options.map((option) => ({ id: option.id, label: option.label })),
  correctAnswers: [...question.correctAnswers],
  difficulty: question.difficulty,
  explanation: question.explanation ?? null,
  round: question.round,
  position: question.position,
  timeLimit: question.timeLimit ?? null,
  points: question.points ?? DEFAULT_QUESTION_POINTS,
  uiSpec: question.uiSpec ?? null,
});

const toAnswerRow = (answer: QuizAnswerInsert): typeof quizAnswer.$inferInsert => ({
  ...answer,
  textAnswer: answer.textAnswer ?? null,
});

export class QuizRepository extends Context.Service<QuizRepository>()("QuizRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const insertQuestions = Effect.fn("QuizRepository.insertQuestions")(function* (
      questions: ReadonlyArray<QuizQuestionInsert>,
    ) {
      yield* database.use(async (db) => {
        for (const question of questions) {
          await db.insert(quizQuestion).values(toQuestionRow(question));
        }
      });
    });

    const getQuestionsByRound = Effect.fn("QuizRepository.getQuestionsByRound")(function* (
      round: number,
    ) {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(quizQuestion).where(eq(quizQuestion.round, round));
        return rows.map(mapQuestion);
      });
    });

    const createAnswer = Effect.fn("QuizRepository.createAnswer")(function* (
      answer: QuizAnswerInsert,
    ) {
      return yield* database.use(async (db) => {
        const [row] = await db.insert(quizAnswer).values(toAnswerRow(answer)).returning();
        return mapAnswer(row);
      });
    });

    const getAnswersByQuestion = Effect.fn("QuizRepository.getAnswersByQuestion")(function* (
      questionId: string,
    ) {
      return yield* database.use(async (db) => {
        const rows = await db
          .select()
          .from(quizAnswer)
          .where(eq(quizAnswer.questionId, questionId));
        return rows.map(mapAnswer);
      });
    });

    const createTeams = Effect.fn("QuizRepository.createTeams")(function* (
      teams: ReadonlyArray<QuizTeamInsert>,
    ) {
      yield* database.use(async (db) => {
        for (const team of teams) {
          await db.insert(quizTeam).values(team);
        }
      });
    });

    const getTeams = Effect.fn("QuizRepository.getTeams")(function* () {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(quizTeam);
        return rows.map(mapTeam);
      });
    });

    const recordSeenQuestions = Effect.fn("QuizRepository.recordSeenQuestions")(function* (
      userId: string,
      questionHashes: ReadonlyArray<string>,
    ) {
      yield* database.use(async (db) => {
        const seenAt = Date.now();
        for (const questionHash of questionHashes) {
          await db
            .insert(questionHistory)
            .values({ questionHash, userId, seenAt })
            .onConflictDoNothing();
        }
      });
    });

    const getSeenQuestionHashes = Effect.fn("QuizRepository.getSeenQuestionHashes")(function* (
      userId: string,
    ) {
      return yield* database.use(async (db) => {
        const rows = await db
          .select({ hash: questionHistory.questionHash })
          .from(questionHistory)
          .where(eq(questionHistory.userId, userId));
        return rows.map((row) => row.hash);
      });
    });

    return {
      insertQuestions,
      getQuestionsByRound,
      createAnswer,
      getAnswersByQuestion,
      createTeams,
      getTeams,
      recordSeenQuestions,
      getSeenQuestionHashes,
    };
  }),
}) {
  static readonly layer = Layer.effect(QuizRepository, QuizRepository.make);
}
