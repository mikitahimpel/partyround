import { Context, type Effect } from "effect";
import type { DatabaseError } from "@partyround/server-db";
import type { RoundSettingsBody } from "@partyround/games";
import type { GameModeId, Room, RoomPack, RoomSession, SessionScore } from "@partyround/schema";

/** The pack a session plays, as the lobby names it, with the round it was loaded with. */
export type SessionPack = {
  readonly pack: RoomPack;
  readonly round?: RoundSettingsBody;
};

export type SessionStart = {
  readonly gameId: GameModeId;
  readonly pack?: SessionPack;
  // The game's position in the room's game night, when a night starts it.
  readonly nightIndex?: number;
};

export type SessionServiceShape = {
  /** The game on the table, or the last one played. A room that has none gets one for its mode. */
  readonly current: (room: Room) => Effect.Effect<RoomSession, DatabaseError>;
  /** Every session the room played, first to last. */
  readonly history: (room: Room) => Effect.Effect<ReadonlyArray<RoomSession>, DatabaseError>;
  /**
   * Ends the current session and starts the next one. The room's `mode` names the new game as
   * part of the same write, so a client that reloads the room afterwards finds it.
   */
  readonly start: (room: Room, start: SessionStart) => Effect.Effect<RoomSession, DatabaseError>;
  /** Ends the current session; the room keeps it as its current one until the next starts. */
  readonly end: (room: Room) => Effect.Effect<RoomSession, DatabaseError>;
  /** Names the pack the current session plays. */
  readonly loadPack: (room: Room, pack: SessionPack) => Effect.Effect<RoomSession, DatabaseError>;
  /** Keeps the final scores of the game on the table, once it finished. */
  readonly recordScores: (
    room: Room,
    scores: ReadonlyArray<SessionScore>,
  ) => Effect.Effect<void, DatabaseError>;
};

/** The games a room plays, one after another, each a session. */
export class SessionService extends Context.Service<SessionService, SessionServiceShape>()(
  "SessionService",
) {}
