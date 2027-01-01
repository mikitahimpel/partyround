import { Context, type Effect } from "effect";
import type { DatabaseError } from "@partyround/server-db";
import type { RoundSettingsBody } from "@partyround/games";
import type { GameModeId, QueuedGame, Room } from "@partyround/schema";

/** A game to queue: the game, and the pack and round settings it will be played with. */
export type QueueRequest = {
  readonly gameId: GameModeId;
  readonly packId?: string;
  readonly round?: RoundSettingsBody;
};

/** A queued game as the room starts it, its round settings with it. */
export type QueueEntry = QueuedGame & { readonly round?: RoundSettingsBody };

export type QueueServiceShape = {
  readonly list: (room: Room) => Effect.Effect<ReadonlyArray<QueueEntry>, DatabaseError>;
  /** Adds a game at the end of the queue. */
  readonly add: (room: Room, request: QueueRequest) => Effect.Effect<QueueEntry, DatabaseError>;
  readonly remove: (room: Room, id: string) => Effect.Effect<void, DatabaseError>;
  /** Puts the queue in the order of `ids`; games it leaves out keep their place after them. */
  readonly reorder: (
    room: Room,
    ids: ReadonlyArray<string>,
  ) => Effect.Effect<ReadonlyArray<QueueEntry>, DatabaseError>;
  /** The first game in the queue, taken off it; none when the queue is empty. */
  readonly takeNext: (room: Room) => Effect.Effect<QueueEntry | undefined, DatabaseError>;
};

/** The games a room will play next, in order. */
export class QueueService extends Context.Service<QueueService, QueueServiceShape>()(
  "QueueService",
) {}
