import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core"
import { player } from "./player.js"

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
)
