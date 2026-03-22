import { Context, Data, Effect, Layer } from "effect"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import { eq } from "drizzle-orm"
import { quizQuestion, quizAnswer } from "@party-games/db/schema/quiz"

export class DbError extends Data.TaggedError("DbError")<{
  readonly message: string
}> {}

export class QuizRepository extends Context.Tag("QuizRepository")<
  QuizRepository,
  {
    readonly createQuestion: (args: {
      id: string
      question: string
      options: string[]
      correctOptionIndex: number
      round: number
      timeLimit: number | null
    }) => Effect.Effect<typeof quizQuestion.$inferSelect, DbError>

    readonly getQuestionsByRound: (round: number) => Effect.Effect<
      ReadonlyArray<typeof quizQuestion.$inferSelect>, DbError
    >

    readonly createAnswer: (args: {
      questionId: string
      userId: string
      selectedOptionIndex: number
      answeredAt: number
    }) => Effect.Effect<typeof quizAnswer.$inferSelect, DbError>

    readonly getAnswersByQuestion: (questionId: string) => Effect.Effect<
      ReadonlyArray<typeof quizAnswer.$inferSelect>, DbError
    >
  }
>() {}

export const QuizRepositoryLive = Layer.effect(
  QuizRepository,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle

    return {
      createQuestion: (args) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(quizQuestion).values({
              ...args,
              options: args.options as any,
            }).returning()
            return row
          },
          catch: (e): DbError => new DbError({ message: String(e) }),
        }),

      getQuestionsByRound: (round) =>
        Effect.tryPromise({
          try: async () => db.select().from(quizQuestion).where(eq(quizQuestion.round, round)),
          catch: (e): DbError => new DbError({ message: String(e) }),
        }),

      createAnswer: (args) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(quizAnswer).values(args).returning()
            return row
          },
          catch: (e): DbError => new DbError({ message: String(e) }),
        }),

      getAnswersByQuestion: (questionId) =>
        Effect.tryPromise({
          try: async () => db.select().from(quizAnswer).where(eq(quizAnswer.questionId, questionId)),
          catch: (e): DbError => new DbError({ message: String(e) }),
        }),
    }
  }),
)
