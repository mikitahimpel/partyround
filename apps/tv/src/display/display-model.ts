import { Schema } from "effect";
import { Seat } from "@partyround/game-core";

export const Standing = Schema.Struct({
  playerId: Schema.String,
  score: Schema.Int,
  gained: Schema.Int,
});

export type Standing = typeof Standing.Type;

export const Room = Schema.Struct({
  joinCode: Schema.String,
  joinUrl: Schema.String,
  gameTitle: Schema.String,
});

export type Room = typeof Room.Type;

export const Session = Schema.Struct({
  room: Room,
  seats: Schema.Array(Seat),
});

export type Session = typeof Session.Type;

export const Round = Schema.Struct({
  number: Schema.Int,
  total: Schema.Int,
  startedAt: Schema.Number,
  endsAt: Schema.Number,
});

export type Round = typeof Round.Type;

export { Seat };
