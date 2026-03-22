import { Schema } from "effect"
import { GameModeId } from "./game-state.js"
import { QuizConfig, QuizTeamMode } from "./quiz.js"

export const RoomStatus = Schema.Literal(
  "created",
  "open",
  "active",
  "completed",
  "archived",
)
export type RoomStatus = typeof RoomStatus.Type

export const RoomSettings = Schema.Struct({
  maxPlayers: Schema.Number,
  rounds: Schema.optional(Schema.Number),
  timerSeconds: Schema.optional(Schema.Number),
  teamMode: Schema.optional(QuizTeamMode),
  quizConfig: Schema.optional(QuizConfig),
})
export type RoomSettings = typeof RoomSettings.Type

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
})
export type Room = typeof Room.Type
