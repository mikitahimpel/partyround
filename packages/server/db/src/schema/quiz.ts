import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core"
import { player } from "./player.js"

export const quizQuestion = sqliteTable("quiz_question", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  options: text("options", { mode: "json" }).notNull().$type<string[]>(),
  correctOptionIndex: integer("correct_option_index", { mode: "number" }).notNull(),
  round: integer("round", { mode: "number" }).notNull(),
  timeLimit: integer("time_limit", { mode: "number" }),
})

export const quizAnswer = sqliteTable(
  "quiz_answer",
  {
    questionId: text("question_id")
      .notNull()
      .references(() => quizQuestion.id),
    userId: text("user_id")
      .notNull()
      .references(() => player.userId),
    selectedOptionIndex: integer("selected_option_index", { mode: "number" }).notNull(),
    answeredAt: integer("answered_at", { mode: "number" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.questionId, table.userId] }),
  ],
)
