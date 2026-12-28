import { Schema } from "effect";

export const PlayerStatus = Schema.Literals(["not-ready", "ready", "disconnected"]);
export type PlayerStatus = typeof PlayerStatus.Type;

export const Player = Schema.Struct({
  userId: Schema.String,
  displayName: Schema.String,
  isAdmin: Schema.Boolean,
  status: PlayerStatus,
});
export type Player = typeof Player.Type;
export type PlayerEncoded = typeof Player.Encoded;
