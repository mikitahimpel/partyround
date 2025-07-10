import {
  sqliteTable,
  text,
  integer,
  primaryKey,
  int,
} from "drizzle-orm/sqlite-core";

export const player = sqliteTable("player", {
  userId: text("user_id").primaryKey(),
  status: text("status", {
    enum: ["not ready", "ready", "disconnected"],
  }).notNull(),
  isAdmin: integer("is_admin", { mode: "boolean" }).notNull(),
});

export const game = sqliteTable("game", {
  id: int("id").primaryKey({ autoIncrement: true }),
  status: text("status", {
    enum: ["waiting", "playing", "planning", "paused", "finished", "round-ended"],
  })
    .notNull()
    .default("waiting"),
  activeRound: integer("active_round", { mode: "number" }),
  activeRolePosition: integer("active_role_position", { mode: "number" }),
});

export const role = sqliteTable(
  "role",
  {
    name: text("name"),
    createdBy: text("created_by")
      .notNull()
      .references(() => player.userId),
    createdTo: text("created_to")
      .notNull()
      .references(() => player.userId),
    round: integer("round", { mode: "number" }).notNull(),
    position: integer("position", { mode: "number" }).notNull(),
    isGuessed: integer("is_guessed", { mode: "boolean" })
      .notNull()
      .default(false),
  },
  (table) => [
    primaryKey({ columns: [table.createdBy, table.createdTo, table.round] }),
  ],
);
