import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { room } from "./room";

/** The games a room will play next, in order: the host adds, moves and removes them. */
export const roomQueue = sqliteTable(
  "room_queue",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id")
      .notNull()
      .references(() => room.id),
    // The order the room plays them in; gaps are allowed, the smallest goes first.
    position: integer("position", { mode: "number" }).notNull(),
    gameId: text("game_id").notNull(),
    packId: text("pack_id"),
    // The round settings the pack is loaded with (`RoundSettingsBody`).
    round: text("round", { mode: "json" }),
    addedAt: integer("added_at", { mode: "number" }).notNull(),
  },
  (table) => [index("room_queue_room").on(table.roomId, table.position)],
);
