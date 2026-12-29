import { Schema } from "effect";

export const GameModeId = Schema.Literals(["who-am-i", "quiz", "signal", "board"]);
export type GameModeId = typeof GameModeId.Type;

export const GameStatus = Schema.Literals([
  "starting",
  "waiting",
  "planning",
  "playing",
  "paused",
  "finished",
  "round-ended",
]);
export type GameStatus = typeof GameStatus.Type;

export const Game = Schema.Struct({
  status: GameStatus,
  activeRound: Schema.NullOr(Schema.Number),
  activeRolePosition: Schema.NullOr(Schema.Number),
});
export type Game = typeof Game.Type;

export const StartedGame = Schema.Struct({
  status: Schema.Literals(["planning", "playing", "paused", "finished", "round-ended"]),
  activeRound: Schema.Number,
  activeRolePosition: Schema.Number,
});
export type StartedGame = typeof StartedGame.Type;
