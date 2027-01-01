import { Schema } from "effect";
import { UiLocale } from "../locale/ui-locale";
import { RoomPlan } from "./game-night";
import { GameModeId } from "./game-state";
import { QuizConfig, QuizTeamMode } from "./quiz";

export const RoomStatus = Schema.Literals(["created", "open", "active", "completed", "archived"]);
export type RoomStatus = typeof RoomStatus.Type;

// The pack waiting in the room for its next game, as the lobby names it. `unit` is the game's
// own word for an item ("questions", "roles"), from its content summary.
export const RoomPack = Schema.Struct({
  packId: Schema.String,
  title: Schema.String,
  count: Schema.Number,
  unit: Schema.String,
  // The language the pack is written in; the room's screens speak it once it is loaded.
  language: Schema.optional(UiLocale),
});
export type RoomPack = typeof RoomPack.Type;

export const RoomSettings = Schema.Struct({
  pack: Schema.optional(RoomPack),
  // The host's language when the room was made: the TV speaks it before any pack says otherwise.
  language: Schema.optional(UiLocale),
  maxPlayers: Schema.Number,
  rounds: Schema.optional(Schema.Number),
  timerSeconds: Schema.optional(Schema.Number),
  teamMode: Schema.optional(QuizTeamMode),
  quizConfig: Schema.optional(QuizConfig),
});
export type RoomSettings = typeof RoomSettings.Type;

/** The game on a room's table, or the last one it played. */
export const RoomCurrentSession = Schema.Struct({
  id: Schema.String,
  gameId: GameModeId,
  position: Schema.Int,
  startedAt: Schema.Number,
  endedAt: Schema.optional(Schema.Number),
});
export type RoomCurrentSession = typeof RoomCurrentSession.Type;

/** A game waiting its turn in a room's queue, with the pack it will be played with. */
export const QueuedGame = Schema.Struct({
  id: Schema.String,
  gameId: GameModeId,
  packId: Schema.optional(Schema.String),
  packTitle: Schema.optional(Schema.String),
});
export type QueuedGame = typeof QueuedGame.Type;

export const Room = Schema.Struct({
  id: Schema.String,
  code: Schema.String,
  name: Schema.String,
  mode: GameModeId,
  status: RoomStatus,
  maxPlayers: Schema.Number,
  createdBy: Schema.String,
  coverImageUrl: Schema.NullOr(Schema.String),
  settings: RoomSettings,
  plan: Schema.optional(RoomPlan),
  // When the room last changed (ISO 8601); for a finished room, when it ended. Optional so
  // clients and fixtures from before it still decode.
  updatedAt: Schema.optional(Schema.String),
  // The room is a place, its games are sessions. A room with no current session has no game
  // chosen yet; `mode` then names a placeholder kept for clients that know only games.
  currentSession: Schema.optional(RoomCurrentSession),
  // How many of its games the room finished, each with its scores.
  gamesPlayed: Schema.optional(Schema.Int),
  // The games the room plays next, first to last; the host starts them one by one.
  queue: Schema.optional(Schema.Array(QueuedGame)),
});
export type Room = typeof Room.Type;

/** Whether the room's host has chosen a game for it yet. */
export const hasGameChosen = (room: Room) => room.currentSession !== undefined;
