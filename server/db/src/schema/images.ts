import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./user";

// Bytes live in R2 under the id; this row says who owns them and what they are.
export const images = sqliteTable(
  "images",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    contentType: text("content_type").notNull(),
    size: integer("size", { mode: "number" }).notNull(),
    width: integer("width", { mode: "number" }).notNull(),
    height: integer("height", { mode: "number" }).notNull(),
    alt: text("alt"),
    source: text("source").notNull(),
    createdAt: integer("created_at", { mode: "number" }).notNull(),
  },
  (table) => [index("images_owner").on(table.ownerId)],
);
