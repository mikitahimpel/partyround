import { AsyncResult, Atom } from "effect/reactivity";
import {
  DisplayKey,
  displayKeyOf,
  displayPairingAtom,
  roomAtom,
} from "@partyround/client-session";
import type { Room } from "@partyround/schema";

import { displayedGames } from "./games.ts";
import type { DisplayLinks } from "./links.ts";
import { roomCardOf, screenOfPairing } from "./project-screen.ts";
import { TvScreen } from "./tv-screen.ts";

// The room's mode picks which game's display socket to open and which big screen draws it.
const liveScreenOf = (links: DisplayLinks, get: Atom.AtomContext, room: Room, key: DisplayKey) => {
  const game = displayedGames[room.mode];
  return game.liveScreen(get, roomCardOf(links, room, game.title), key);
};

/** A display watching a room by its code alone: no pairing, no id, the room's public view. */
export const watchKeyOf = (roomCode: string) =>
  new DisplayKey({ roomCode, displayId: "", token: "" });

/**
 * A live display: the pairing loop, then the paired room and its display socket, all from the
 * session package's atoms. Nothing here speaks the protocol itself. Given a room code to watch,
 * it shows that room by its code and skips pairing.
 */
export const makeLiveScreenAtom = (
  links: DisplayLinks,
  watchedRoom: string | null = null,
): Atom.Atom<TvScreen> => {
  const pairedScreenAtom = Atom.family((key: DisplayKey) =>
    Atom.make((get): TvScreen =>
      AsyncResult.match(get(roomAtom(key.roomCode)), {
        onInitial: () => TvScreen.LoadingRoom(),
        onFailure: () => TvScreen.RoomMissing(),
        onSuccess: ({ value: room }) => liveScreenOf(links, get, room, key),
      }),
    ),
  );
  if (watchedRoom !== null) {
    const watched = pairedScreenAtom(watchKeyOf(watchedRoom));
    return Atom.make((get): TvScreen => get(watched));
  }
  return Atom.make((get): TvScreen =>
    screenOfPairing(get(displayPairingAtom), {
      pairUrlOf: links.pairUrlOf,
      paired: (display, roomCode) => get(pairedScreenAtom(displayKeyOf(display, roomCode))),
    }),
  );
};
