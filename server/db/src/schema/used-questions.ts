import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * The questions a group has met: played in a room, kept in a saved pack or generated for it.
 * A scope is an owner (`owner:<userId>`) or one room (`room:<roomId>`); the AI generators read
 * both to avoid repeating a question. Keys are the normalized texts the repeat check compares.
 */
export const usedQuestions = sqliteTable(
  "used_questions",
  {
    scope: text("scope").notNull(),
    questionKey: text("question_key").notNull(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    theme: text("theme"),
    source: text("source", { enum: ["pack", "played", "generated"] }).notNull(),
    seenAt: integer("seen_at", { mode: "number" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.scope, table.questionKey] }),
    index("used_questions_recent").on(table.scope, table.seenAt),
  ],
);
