import { Schema } from "effect"
import { Room, RoomSettings } from "../domain/room.js"
import { GameModeId } from "../domain/game-state.js"

export const CreateRoom = {
  path: "/api/rooms" as const,
  method: "POST" as const,
  request: Schema.Struct({
    name: Schema.String,
    mode: GameModeId,
    settings: RoomSettings,
  }),
  response: Room,
}

export const GetRoom = {
  path: "/api/rooms/:code" as const,
  method: "GET" as const,
  request: Schema.Struct({ code: Schema.String }),
  response: Room,
}

export const ListMyRooms = {
  path: "/api/rooms" as const,
  method: "GET" as const,
  request: Schema.Struct({}),
  response: Schema.Array(Room),
}

export const JoinRoom = {
  path: "/api/rooms/:code/join" as const,
  method: "POST" as const,
  request: Schema.Struct({
    code: Schema.String,
    displayName: Schema.optional(Schema.String),
  }),
  response: Schema.Struct({
    room: Room,
    sessionToken: Schema.String,
  }),
}
