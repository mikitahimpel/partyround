import { Schema } from "effect";
import { GameModeId } from "./game-state";
import { RoomPack } from "./room";

/**
 * One game played in a room. A room keeps its code, players and TV across any number of them;
 * the room's current session is the game on the table, or the last one played.
 */
export const RoomSession = Schema.Struct({
  id: Schema.String,
  roomId: Schema.String,
  // 0, 1, 2… in the order the room played them.
  position: Schema.Int,
  gameId: GameModeId,
  packId: Schema.optional(Schema.String),
  pack: Schema.optional(RoomPack),
  // The game's position in the room's game night, when a night started it.
  nightIndex: Schema.optional(Schema.Int),
  startedAt: Schema.Number,
  endedAt: Schema.optional(Schema.Number),
});
export type RoomSession = typeof RoomSession.Type;

export const isSessionOver = (session: RoomSession) => session.endedAt !== undefined;
