import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { GameModeId, Room, RoomSession, RoomStatus } from "@partyround/schema";
import {
  ApiErrors,
  boundedText,
  STRICT_PARSE_OPTIONS,
  strictPayload,
} from "@partyround/protocol-http";
import { RoomName, RoomSettingsInput } from "./room-fields";
import { Authentication } from "@partyround/protocol-auth";

const ROOM_CODE_MAX = 16;
const DISPLAY_NAME_MAX = 40;

export const RoomCodeParams = { code: boundedText(1, ROOM_CODE_MAX) };

// A room is a place: its name is enough. Clients from before sessions still name its first game.
export const CreateRoomPayload = Schema.Struct({
  name: RoomName,
  mode: Schema.optional(GameModeId),
  settings: RoomSettingsInput,
});
export type CreateRoomPayload = typeof CreateRoomPayload.Type;

export const UpdateRoomPayload = Schema.Struct({
  name: Schema.optional(RoomName),
  status: Schema.optional(RoomStatus),
  settings: Schema.optional(RoomSettingsInput),
});
export type UpdateRoomPayload = typeof UpdateRoomPayload.Type;

export const JoinRoomPayload = Schema.Struct({
  code: Schema.optional(boundedText(1, ROOM_CODE_MAX)),
  displayName: Schema.optional(boundedText(1, DISPLAY_NAME_MAX)),
});
export type JoinRoomPayload = typeof JoinRoomPayload.Type;

export const JoinedRoom = Schema.Struct({
  room: Room,
  userId: Schema.String,
  token: Schema.String,
});
export type JoinedRoom = typeof JoinedRoom.Type;

export const RoomsApi = HttpApiGroup.make("rooms").add(
  HttpApiEndpoint.post("create", "/rooms", {
    payload: CreateRoomPayload,
    success: Room,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("list", "/rooms", {
    success: Schema.Array(Room),
    error: ApiErrors,
  }).middleware(Authentication),
  HttpApiEndpoint.get("get", "/rooms/:code", {
    params: RoomCodeParams,
    success: Room,
    error: ApiErrors,
  }),
  HttpApiEndpoint.put("update", "/rooms/:code", {
    params: RoomCodeParams,
    payload: UpdateRoomPayload,
    success: Room,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // The games the room played, first to last, each with its scores once it finished.
  HttpApiEndpoint.get("sessions", "/rooms/:code/sessions", {
    params: RoomCodeParams,
    success: Schema.Array(RoomSession),
    error: ApiErrors,
  }),
  HttpApiEndpoint.post("join", "/rooms/:code/join", {
    params: RoomCodeParams,
    payload: JoinRoomPayload,
    success: JoinedRoom,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
);
