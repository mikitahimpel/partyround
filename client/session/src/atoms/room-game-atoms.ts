import { Option } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import {
  planProgress,
  type GameModeId,
  type PlanProgress,
  type Room,
  type RoomPack,
} from "@partyround/schema";
import type { RoomKey } from "../room/room-key";
import { roomAtom, roomViewAtom } from "./api-atoms";
import { loadedPackFor, switchedFor } from "./room-sessions";

/** The game on the room's table, as its lobby names it. */
export interface LobbySession {
  readonly gameId: GameModeId;
  /** The pack waiting for the game, once the host loaded one. */
  readonly pack: Option.Option<RoomPack>;
  /** "Game 2 of 4", when a game night runs the room. */
  readonly night: Option.Option<PlanProgress>;
}

/**
 * The room's current game. A pack the room pushed since this player connected is newer than the
 * room they loaded, so it wins.
 */
export const lobbySessionOf = (room: Room, pushed: Option.Option<RoomPack>): LobbySession => ({
  gameId: room.mode,
  pack: Option.orElse(pushed, () => Option.fromNullishOr(room.settings.pack)),
  night: planProgress(room.plan),
});

/**
 * What to reload once the room moved to another game: the room, whose new mode opens that
 * game's socket. Nothing while the room is still on the game this socket plays, or while it
 * reloads (it still holds the old game then, so nothing asks twice).
 */
export const switchReloads = (
  room: AsyncResult.AsyncResult<Room, unknown>,
  switchedTo: string | null,
): ReadonlyArray<Atom.Atom<unknown>> => {
  if (switchedTo === null) return [];
  if (!AsyncResult.isSuccess(room) || room.waiting) return [];
  if (switchedTo === room.value.mode) return [];
  return [roomAtom(room.value.code)];
};

/** The lobby's view of the game on the table, or none until the room has loaded. */
export const lobbySessionAtom = Atom.family((key: RoomKey) =>
  Atom.make((get): Option.Option<LobbySession> => {
    const room = get(roomViewAtom(key.roomCode));
    if (!AsyncResult.isSuccess(room)) return Option.none();
    const pushed = get(loadedPackFor(key.mode)(key));
    return Option.some(lobbySessionOf(room.value, pushed));
  }),
);

/**
 * The atoms a player's page refreshes to follow the room to its next game without reloading:
 * the socket of the game it left closes on `Switched`, and the room's new mode opens the next.
 */
export const gameSwitchAtom = Atom.family((key: RoomKey) =>
  Atom.make((get) => switchReloads(get(roomAtom(key.roomCode)), get(switchedFor(key.mode)(key)))),
);
