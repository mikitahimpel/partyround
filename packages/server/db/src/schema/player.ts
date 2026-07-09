import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const player = sqliteTable("player", {
  userId: text("user_id").primaryKey(),
  displayName: text("display_name"),
  status: text("status", {
    enum: ["not-ready", "ready", "disconnected"],
  }).notNull(),
  isAdmin: integer("is_admin", { mode: "boolean" }).notNull(),
});
