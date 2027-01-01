import { Effect, Option, Schema } from "effect";
import { displayRevoked, makeDisplayEventSchema } from "@partyround/game-sdk";
import { encodeDisplaySnapshot } from "./room-apply";
import { roomMessageFor } from "./room-meta-sync";
import { openRoom, type RoomOpening } from "./ws-handler";

// `Revoked` carries no game data, so it is encoded the same way for every game.
export const DISPLAY_REVOKED_MESSAGE = Schema.encodeSync(
  Schema.fromJsonString(makeDisplayEventSchema(Schema.Never)),
)(displayRevoked);

// A display never takes a seat: it only reads the room, so opening it changes nothing stored. It
// gets the game's snapshot and, at protocol 2, the room's own message.
export const connectDisplay = Effect.fn("connectDisplay")(function* (
  opening: RoomOpening,
  version: number,
) {
  const stored = yield* openRoom(opening);
  const room = yield* roomMessageFor(stored, version);
  return [encodeDisplaySnapshot(stored), ...Option.toArray(room)];
});
