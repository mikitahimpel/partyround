import { sqliteTable, text, integer, int } from "drizzle-orm/sqlite-core";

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
