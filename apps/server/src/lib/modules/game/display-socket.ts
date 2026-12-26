import { Effect, Schema } from "effect";
import { displayRevoked, makeDisplayEventSchema } from "@partyround/game-core";
import { encodeDisplaySnapshot } from "./room-apply";
import { openRoom, type RoomOpening } from "./ws-handler";

// `Revoked` carries no game data, so it is encoded the same way for every game.
export const DISPLAY_REVOKED_MESSAGE = Schema.encodeSync(
  Schema.fromJsonString(makeDisplayEventSchema(Schema.Never)),
)(displayRevoked);

// A display never takes a seat: it only reads the room, so opening it changes nothing stored.
export const connectDisplay = Effect.fn("connectDisplay")(function* (opening: RoomOpening) {
  const stored = yield* openRoom(opening);
  return encodeDisplaySnapshot(stored);
});
