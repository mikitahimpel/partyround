import { Schema } from "effect";
import { PackBody, RoundSettingsBody } from "@partyround/games";
import { GameModeId, RoomSettings } from "@partyround/schema";

// What the worker sends the room to load a pack, or to move on to the next game with one.
export const RoomSetupRequest = Schema.Struct({
  opening: Schema.Struct({ mode: GameModeId, settings: RoomSettings }),
  pack: PackBody,
  round: Schema.optional(RoundSettingsBody),
});
export type RoomSetupRequest = typeof RoomSetupRequest.Type;
