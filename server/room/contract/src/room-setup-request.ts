import { Schema } from "effect";
import { PackBody, RoundSettingsBody } from "@partyround/games";
import { GameModeId, RoomSettings } from "@partyround/schema";

// A game night's switch names the positions of the game it leaves and the one it enters, so
// the room keeps the game it leaves and returns to it whole.
export const NightMove = Schema.Struct({ leaving: Schema.Int, entering: Schema.Int });
export type NightMove = typeof NightMove.Type;

// What the worker sends the room to load a pack, or to move on to another game with one. The
// pack is used when the game being entered was never played in this room.
export const RoomSetupRequest = Schema.Struct({
  opening: Schema.Struct({ mode: GameModeId, settings: RoomSettings }),
  pack: PackBody,
  round: Schema.optional(RoundSettingsBody),
  move: Schema.optional(NightMove),
});
export type RoomSetupRequest = typeof RoomSetupRequest.Type;
