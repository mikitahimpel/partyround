import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./user";

export const packs = sqliteTable(
  "packs",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    gameId: text("game_id").notNull(),
    title: text("title").notNull(),
    language: text("language").notNull(),
    content: text("content", { mode: "json" }).notNull(),
    source: text("source").notNull(),
    createdAt: integer("created_at", { mode: "number" }).notNull(),
    updatedAt: integer("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [index("packs_owner_game").on(table.ownerId, table.gameId)],
);

export const gameNights = sqliteTable(
  "game_nights",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    scheduledFor: integer("scheduled_for", { mode: "number" }),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "number" }).notNull(),
    updatedAt: integer("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [index("game_nights_owner").on(table.ownerId)],
);

export const gameNightRounds = sqliteTable(
  "game_night_rounds",
  {
    gameNightId: text("game_night_id")
      .notNull()
      .references(() => gameNights.id, { onDelete: "cascade" }),
    position: integer("position", { mode: "number" }).notNull(),
    gameId: text("game_id").notNull(),
    // A pack in a plan cannot be deleted; the service answers with a conflict first.
    packId: text("pack_id")
      .notNull()
      .references(() => packs.id),
    settings: text("settings", { mode: "json" }),
  },
  (table) => [
    primaryKey({ columns: [table.gameNightId, table.position] }),
    index("game_night_rounds_pack").on(table.packId),
  ],
);
