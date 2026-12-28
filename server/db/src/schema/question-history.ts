import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const questionHistory = sqliteTable(
  "question_history",
  {
    questionHash: text("question_hash").notNull(),
    userId: text("user_id").notNull(),
    seenAt: integer("seen_at", { mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.questionHash, table.userId] })],
);
