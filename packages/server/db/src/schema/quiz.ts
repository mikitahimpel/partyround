import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
import { player } from "./player";

export const quizQuestion = sqliteTable("quiz_question", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  controlType: text("control_type", {
    enum: ["single-select", "multi-select", "text-input"],
  }).notNull(),
  options: text("options", { mode: "json" })
    .notNull()
    .$type<Array<{ id: string; label: string }>>(),
  correctAnswers: text("correct_answers", { mode: "json" }).notNull().$type<string[]>(),
  difficulty: text("difficulty", { enum: ["easy", "medium", "hard", "mixed"] }).notNull(),
  explanation: text("explanation"),
  round: integer("round", { mode: "number" }).notNull(),
  position: integer("position", { mode: "number" }).notNull(),
  timeLimit: integer("time_limit", { mode: "number" }),
  points: integer("points", { mode: "number" }).notNull().default(10),
  uiSpec: text("ui_spec", { mode: "json" }).$type<Record<string, unknown>>(),
});

export const quizAnswer = sqliteTable(
  "quiz_answer",
  {
    questionId: text("question_id")
      .notNull()
      .references(() => quizQuestion.id),
    userId: text("user_id")
      .notNull()
      .references(() => player.userId),
    selectedOptionIds: text("selected_option_ids", { mode: "json" }).notNull().$type<string[]>(),
    textAnswer: text("text_answer"),
    answeredAt: integer("answered_at", { mode: "number" }).notNull(),
    isCorrect: integer("is_correct", { mode: "boolean" }).notNull(),
    points: integer("points", { mode: "number" }).notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.questionId, table.userId] })],
);

export const quizTeam = sqliteTable("quiz_team", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  playerIds: text("player_ids", { mode: "json" }).notNull().$type<string[]>(),
});

export const questionHistory = sqliteTable(
  "question_history",
  {
    questionHash: text("question_hash").notNull(),
    userId: text("user_id").notNull(),
    seenAt: integer("seen_at", { mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.questionHash, table.userId] })],
);
