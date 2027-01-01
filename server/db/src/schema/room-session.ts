import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { room } from "./room";

/** One game played in a room: a room plays any number of them, one after another. */
export const roomSession = sqliteTable(
  "room_session",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id")
      .notNull()
      .references(() => room.id),
    // 0, 1, 2… in the order the room played them.
    position: integer("position", { mode: "number" }).notNull(),
    gameId: text("game_id").notNull(),
    packId: text("pack_id"),
    // The pack as the lobby names it (`RoomPack`), once the room has loaded it.
    pack: text("pack", { mode: "json" }),
    // The round settings the pack was loaded with, as the game reads them.
    round: text("round", { mode: "json" }),
    // The game's position in the room's game night, when a night started it.
    nightIndex: integer("night_index", { mode: "number" }),
    startedAt: integer("started_at", { mode: "number" }).notNull(),
    endedAt: integer("ended_at", { mode: "number" }),
    // Each player's points once the game finished (`SessionScore[]`).
    scores: text("scores", { mode: "json" }),
  },
  // Also the index for a room's sessions: room_id leads it.
  (table) => [uniqueIndex("room_session_position").on(table.roomId, table.position)],
);
