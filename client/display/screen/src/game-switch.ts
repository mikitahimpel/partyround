import { Data } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import {
  displayKeyOf,
  displayPairingAtom,
  roomAtom,
  type DisplayKey,
  type DisplaySessionState,
} from "@partyround/client-session";
import type { GameModeId, Room } from "@partyround/schema";

import { displayedGames } from "./games.ts";

/** What a paired display has to reload after the host pressed Next game. */
export type GameSwitch = Data.TaggedEnum<{
  Steady: {};
  Follow: { readonly reload: ReadonlyArray<Atom.Atom<unknown>> };
}>;
export const GameSwitch = Data.taggedEnum<GameSwitch>();

export const sessionAtomOf = (
  mode: GameModeId,
  key: DisplayKey,
): Atom.Atom<DisplaySessionState<unknown>> => displayedGames[mode].session(key);

/**
 * A switch to another game reloads the room, whose new mode opens that game's display socket.
 * A switch to the same game also redials this socket, which the server closed.
 */
export const reloadsOf = (
  room: Room,
  key: DisplayKey,
  switchedTo: string,
): ReadonlyArray<Atom.Atom<unknown>> => {
  const reloadRoom = roomAtom(room.code);
  if (switchedTo !== room.mode) {
    return [reloadRoom];
  }
  return [reloadRoom, sessionAtomOf(room.mode, key)];
};

const switchOfRoom = (get: Atom.AtomContext, room: Room, key: DisplayKey): GameSwitch => {
  const screen = get(sessionAtomOf(room.mode, key)).screen;
  if (screen._tag !== "Switched") {
    return GameSwitch.Steady();
  }
  return GameSwitch.Follow({ reload: reloadsOf(room, key, screen.mode) });
};

// While the room reloads it holds the old game, so nothing asks for a second reload.
const switchOfKey = Atom.family((key: DisplayKey) =>
  Atom.make((get): GameSwitch => {
    const result = get(roomAtom(key.roomCode));
    if (!AsyncResult.isSuccess(result) || result.waiting) {
      return GameSwitch.Steady();
    }
    return switchOfRoom(get, result.value, key);
  }),
);

/**
 * The paired room's pending game switch. A display subscribes and refreshes every atom in
 * `Follow.reload`; the screen shows `RoomStage.SwitchingGame` until the next game answers.
 */
export const gameSwitchAtom = Atom.make((get): GameSwitch => {
  const pairing = get(displayPairingAtom);
  if (pairing._tag !== "Paired") {
    return GameSwitch.Steady();
  }
  return get(switchOfKey(displayKeyOf(pairing.display, pairing.roomCode)));
});

/** Runs a switch with the registry's `refresh`. */
export const followSwitch = (
  change: GameSwitch,
  refresh: (atom: Atom.Atom<unknown>) => void,
): void => {
  if (change._tag === "Follow") {
    change.reload.forEach(refresh);
  }
};
