import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { user } from "./user";

export const room = sqliteTable("room", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  mode: text("mode", { enum: ["who-am-i", "quiz", "signal", "board"] }).notNull(),
  status: text("status", {
    enum: ["created", "open", "active", "completed", "archived"],
  })
    .notNull()
    .default("created"),
  maxPlayers: integer("max_players", { mode: "number" }).notNull().default(10),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id),
  coverImageUrl: text("cover_image_url"),
  settings: text("settings", { mode: "json" }),
  plan: text("plan", { mode: "json" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});
