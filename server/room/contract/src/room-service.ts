import { Context, type Effect } from "effect";
import type { DatabaseError } from "@partyround/server-db";
import type { GameModeId, Room, RoomPlan, RoomSettings } from "@partyround/schema";
import type { RoomNotFoundError } from "./room-errors";

export type RoomCreate = {
  readonly name: string;
  // The first game, when the room is made for one; without it the host picks it in the lobby.
  readonly mode?: GameModeId;
  readonly settings: RoomSettings;
  readonly createdBy: string;
  // The first game's position in a game night, when a night opens the room.
  readonly nightIndex?: number;
};

export type RoomChanges = {
  readonly name?: string;
  readonly status?: Room["status"];
  readonly settings?: RoomSettings;
  readonly plan?: RoomPlan;
};

export type RoomServiceShape = {
  readonly create: (room: RoomCreate) => Effect.Effect<Room, DatabaseError>;
  readonly getByCode: (code: string) => Effect.Effect<Room, RoomNotFoundError | DatabaseError>;
  readonly listByUser: (userId: string) => Effect.Effect<ReadonlyArray<Room>, DatabaseError>;
  readonly update: (
    code: string,
    changes: RoomChanges,
  ) => Effect.Effect<Room, RoomNotFoundError | DatabaseError>;
};

export class RoomService extends Context.Service<RoomService, RoomServiceShape>()("RoomService") {}
