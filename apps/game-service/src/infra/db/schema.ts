import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const player = sqliteTable("player", {
  userId: text("user_id").notNull(),
  status: text("status", {
    enum: ["connected", "disconnected"],
  }).notNull(),
  isAdmin: integer("is_admin", { mode: "boolean" }).notNull(),
});

export const game = sqliteTable("game", {
  status: text("status", {
    enum: ["waiting", "playing", "paused", "finished"],
  }).notNull(),
  connectionString: text("connection_string").notNull(),
});
