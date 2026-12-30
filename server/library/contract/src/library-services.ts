import { Context, type Effect } from "effect";
import type {
  CreatePackPayload,
  GameNight,
  GameNightDraft,
  LoadPackPayload,
  Pack,
  PackDraft,
  PackDraftInput,
} from "@partyround/protocol-library";
import type { DatabaseError } from "@partyround/server-db";
import type { ImageStorageError } from "@partyround/server-images-contract";
import type {
  RoomGatewayError,
  RoomNotFoundError,
  RoomPackRefusedError,
} from "@partyround/server-room-contract";
import type { GameModeId, Room } from "@partyround/schema";
import type {
  GameNightNotFoundError,
  LibraryRejectedError,
  PackInUseError,
  PackNotFoundError,
  StoredItemCorruptError,
} from "./library-errors";

type Stored = DatabaseError | StoredItemCorruptError;
type Saved = Stored | LibraryRejectedError | ImageStorageError;
type RoomReached = RoomGatewayError | RoomPackRefusedError;

export type PackServiceShape = {
  readonly get: (ownerId: string, id: string) => Effect.Effect<Pack, PackNotFoundError | Stored>;
  readonly list: (
    ownerId: string,
    gameId: GameModeId | undefined,
  ) => Effect.Effect<ReadonlyArray<Pack>, Stored>;
  readonly create: (ownerId: string, payload: CreatePackPayload) => Effect.Effect<Pack, Saved>;
  readonly update: (
    ownerId: string,
    id: string,
    draft: PackDraft,
  ) => Effect.Effect<Pack, PackNotFoundError | Saved>;
  readonly remove: (
    ownerId: string,
    id: string,
  ) => Effect.Effect<void, PackInUseError | PackNotFoundError | Stored>;
  readonly duplicate: (
    ownerId: string,
    id: string,
  ) => Effect.Effect<Pack, PackNotFoundError | Stored>;
};

/** Content packs: one game's roles, questions or deck, owned by a user. */
export class PackService extends Context.Service<PackService, PackServiceShape>()("PackService") {}

export type GameNightServiceShape = {
  readonly get: (
    ownerId: string,
    id: string,
  ) => Effect.Effect<GameNight, GameNightNotFoundError | Stored>;
  readonly list: (ownerId: string) => Effect.Effect<ReadonlyArray<GameNight>, Stored>;
  readonly create: (
    ownerId: string,
    draft: GameNightDraft,
  ) => Effect.Effect<GameNight, LibraryRejectedError | Stored>;
  readonly update: (
    ownerId: string,
    id: string,
    draft: GameNightDraft,
  ) => Effect.Effect<GameNight, GameNightNotFoundError | LibraryRejectedError | Stored>;
  readonly remove: (
    ownerId: string,
    id: string,
  ) => Effect.Effect<void, GameNightNotFoundError | Stored>;
};

/** Game nights: an ordered list of packs to play in one room. */
export class GameNightService extends Context.Service<GameNightService, GameNightServiceShape>()(
  "GameNightService",
) {}

export type RoomPlanServiceShape = {
  readonly start: (
    ownerId: string,
    nightId: string,
  ) => Effect.Effect<
    Room,
    | GameNightNotFoundError
    | PackNotFoundError
    | LibraryRejectedError
    | RoomNotFoundError
    | RoomReached
    | Stored
  >;
  readonly next: (
    ownerId: string,
    room: Room,
  ) => Effect.Effect<
    Room,
    PackNotFoundError | LibraryRejectedError | RoomNotFoundError | RoomReached | Stored
  >;
  readonly previous: (
    ownerId: string,
    room: Room,
  ) => Effect.Effect<
    Room,
    PackNotFoundError | LibraryRejectedError | RoomNotFoundError | RoomReached | Stored
  >;
  readonly loadPack: (
    ownerId: string,
    room: Room,
    packId: string,
    round?: LoadPackPayload["round"],
  ) => Effect.Effect<
    void,
    PackNotFoundError | LibraryRejectedError | RoomNotFoundError | RoomReached | Stored
  >;
};

/**
 * Runs a game night in a room: starts it, moves to the next or the previous game (the room keeps
 * each game it leaves), loads a single pack.
 */
export class RoomPlanService extends Context.Service<RoomPlanService, RoomPlanServiceShape>()(
  "RoomPlanService",
) {}

export type PackPicturesShape = {
  readonly resolve: (
    ownerId: string,
    input: PackDraftInput,
  ) => Effect.Effect<
    PackDraft,
    DatabaseError | ImageStorageError | LibraryRejectedError | RoomGatewayError
  >;
};

/** Draws and stores every `{ generate }` picture of an authored pack, then checks the pack. */
export class PackPictures extends Context.Service<PackPictures, PackPicturesShape>()(
  "PackPictures",
) {}
