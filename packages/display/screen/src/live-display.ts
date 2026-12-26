import { AsyncResult, Atom } from "effect/reactivity";
import {
  displayKeyOf,
  displayPairingAtom,
  displaySessions,
  roomAtom,
  type DisplayKey,
  type DisplaySessionState,
} from "@partyround/client-session";
import { quizDisplay } from "@partyround/game-quiz-display";
import { signalDisplay } from "@partyround/game-signal-display";
import { whoAmIDisplay } from "@partyround/game-who-am-i-display";
import type { GameModeId, Room } from "@partyround/schema";

import type { DisplayLinks } from "./links.ts";
import {
  roomCardOf,
  screenOfPairing,
  screenOfSession,
  type ToGameStage,
} from "./project-screen.ts";
import { GameStage, TvScreen } from "./tv-screen.ts";

type LiveScreen = (get: Atom.AtomContext, room: Room, key: DisplayKey) => TvScreen;

const liveGame =
  <View>(
    title: string,
    session: (key: DisplayKey) => Atom.Atom<DisplaySessionState<View>>,
    toGame: ToGameStage<View>,
    links: DisplayLinks,
  ): LiveScreen =>
  (get, room, key) =>
    screenOfSession(roomCardOf(links, room, title), get(session(key)), toGame);

// The room's mode picks which game's display socket to open and which view draws it.
const liveScreensOf = (links: DisplayLinks): Readonly<Record<GameModeId, LiveScreen>> => ({
  "who-am-i": liveGame(
    whoAmIDisplay.title,
    displaySessions["who-am-i"].session,
    (view) => GameStage.WhoAmI({ view }),
    links,
  ),
  quiz: liveGame(
    quizDisplay.title,
    displaySessions.quiz.session,
    (view) => GameStage.Quiz({ view }),
    links,
  ),
  signal: liveGame(
    signalDisplay.title,
    displaySessions.signal.session,
    (view) => GameStage.Signal({ view }),
    links,
  ),
});

/**
 * A live display: the pairing loop, then the paired room and its display socket, all from the
 * session package's atoms. Nothing here speaks the protocol itself.
 */
export const makeLiveScreenAtom = (links: DisplayLinks): Atom.Atom<TvScreen> => {
  const liveScreens = liveScreensOf(links);
  const pairedScreenAtom = Atom.family((key: DisplayKey) =>
    Atom.make((get): TvScreen =>
      AsyncResult.match(get(roomAtom(key.roomCode)), {
        onInitial: () => TvScreen.LoadingRoom(),
        onFailure: () => TvScreen.RoomMissing(),
        onSuccess: ({ value: room }) => liveScreens[room.mode](get, room, key),
      }),
    ),
  );
  return Atom.make((get): TvScreen =>
    screenOfPairing(get(displayPairingAtom), {
      pairUrlOf: links.pairUrlOf,
      paired: (display, roomCode) => get(pairedScreenAtom(displayKeyOf(display, roomCode))),
    }),
  );
};
