import { Array as Arr, Clock, Effect, Layer } from "effect";
import { desc, inArray, sql } from "drizzle-orm";
import type { ContentQuestion } from "@partyround/game-sdk";
import { Database, usedQuestions } from "@partyround/server-db";
import {
  EMPTY_AVOID_LIST,
  QuestionIndex,
  type AvoidList,
  type QuestionScope,
  type QuestionSource,
} from "@partyround/server-ai-contract";
import { findRepeats, keyQuestion, normalizeText, type KeyedQuestion } from "./question-match";

// D1 binds at most 100 parameters a statement; a row takes seven.
const ROWS_PER_INSERT = 14;
// The newest questions a check compares against: years of weekly games, one cheap read.
const MAX_KNOWN_QUESTIONS = 5_000;
// What a prompt carries of the avoid list: enough to steer, few enough tokens to be cheap.
const MAX_AVOID_ANSWERS = 40;
const MAX_AVOID_THEMES = 20;

type StoredQuestion = {
  readonly question: string;
  readonly answer: string;
  readonly theme: string | null;
};

/** The index keys a scope is stored under: the owner's, and the room's when there is one. */
export const scopeKeys = (scope: QuestionScope): ReadonlyArray<string> =>
  scope.roomId === undefined
    ? [`owner:${scope.ownerId}`]
    : [`owner:${scope.ownerId}`, `room:${scope.roomId}`];

// One row per question text: SQLite refuses to update the same row twice in one statement.
const distinctQuestions = (questions: ReadonlyArray<ContentQuestion>) =>
  Arr.dedupeWith(
    questions.filter((question) => normalizeText(question.question).length > 0),
    (left, right) => normalizeText(left.question) === normalizeText(right.question),
  );

const rowsOf = (
  scope: QuestionScope,
  questions: ReadonlyArray<ContentQuestion>,
  source: QuestionSource,
  seenAt: number,
) =>
  scopeKeys(scope).flatMap((key) =>
    distinctQuestions(questions).map((question) => ({
      scope: key,
      questionKey: normalizeText(question.question),
      question: question.question,
      answer: question.answer,
      theme: question.theme ?? null,
      source,
      seenAt,
    })),
  );

const distinctNonEmpty = (values: ReadonlyArray<string | null>, limit: number) =>
  Arr.dedupe(
    values.flatMap((value) => (value === null || value.trim() === "" ? [] : [value])),
  ).slice(0, limit);

const avoidListOf = (rows: ReadonlyArray<StoredQuestion>): AvoidList => ({
  themes: distinctNonEmpty(
    rows.map((row) => row.theme),
    MAX_AVOID_THEMES,
  ),
  answers: distinctNonEmpty(
    rows.map((row) => row.answer),
    MAX_AVOID_ANSWERS,
  ),
});

const keyedOf = (row: StoredQuestion): KeyedQuestion =>
  keyQuestion({ question: row.question, answer: row.answer });

export const QuestionIndexLive = Layer.effect(
  QuestionIndex,
  Effect.gen(function* () {
    const database = yield* Database;

    // Newest first, so the avoid list names what the group met most recently.
    const known = (scope: QuestionScope) =>
      database.use((db) =>
        db
          .select({
            question: usedQuestions.question,
            answer: usedQuestions.answer,
            theme: usedQuestions.theme,
          })
          .from(usedQuestions)
          .where(inArray(usedQuestions.scope, [...scopeKeys(scope)]))
          .orderBy(desc(usedQuestions.seenAt))
          .limit(MAX_KNOWN_QUESTIONS),
      );

    const insert = (rows: ReturnType<typeof rowsOf>) =>
      database.use(async (db) => {
        for (const chunk of Arr.chunksOf(rows, ROWS_PER_INSERT)) {
          await db
            .insert(usedQuestions)
            .values(chunk)
            .onConflictDoUpdate({
              target: [usedQuestions.scope, usedQuestions.questionKey],
              set: {
                answer: sql`excluded.answer`,
                theme: sql`excluded.theme`,
                source: sql`excluded.source`,
                seenAt: sql`excluded.seen_at`,
              },
            });
        }
      });

    const record = Effect.fn("QuestionIndex.record")(function* (
      scope: QuestionScope,
      questions: ReadonlyArray<ContentQuestion>,
      source: QuestionSource,
    ) {
      if (questions.length === 0) return;
      const seenAt = yield* Clock.currentTimeMillis;
      yield* insert(rowsOf(scope, questions, source, seenAt)).pipe(
        Effect.catch((error) => Effect.logWarning("QuestionIndex.record failed", error)),
      );
    });

    const knownOrNone = (scope: QuestionScope) =>
      known(scope).pipe(
        Effect.catch((error) =>
          Effect.logWarning("QuestionIndex read failed", error).pipe(Effect.as([])),
        ),
      );

    const repeats = Effect.fn("QuestionIndex.repeats")(function* (
      scope: QuestionScope,
      candidates: ReadonlyArray<ContentQuestion>,
    ) {
      if (candidates.length === 0) return [];
      const rows = yield* knownOrNone(scope);
      return findRepeats(rows.map(keyedOf), candidates);
    });

    const avoidList = Effect.fn("QuestionIndex.avoidList")(function* (scope: QuestionScope) {
      const rows = yield* knownOrNone(scope);
      return rows.length === 0 ? EMPTY_AVOID_LIST : avoidListOf(rows);
    });

    return QuestionIndex.of({ record, repeats, avoidList });
  }),
);
