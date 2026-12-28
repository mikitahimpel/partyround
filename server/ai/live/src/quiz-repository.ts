import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/server-db";
import { eq } from "drizzle-orm";
import { questionHistory } from "@partyround/server-db/schema/question-history";

export class QuizRepository extends Context.Service<QuizRepository>()("QuizRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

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

    return { recordSeenQuestions, getSeenQuestionHashes };
  }),
}) {
  static readonly layer = Layer.effect(QuizRepository, QuizRepository.make);
}
