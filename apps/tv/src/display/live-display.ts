import { AsyncResult, Atom } from "effect/reactivity";
import {
  displayKeyOf,
  displayPairingAtom,
  displaySessions,
  roomAtom,
  type DisplayKey,
  type DisplaySessionState,
} from "@partyround/client-session";
import { quizTvModel } from "@partyround/game-quiz-tv/model";
import { signalTvModel } from "@partyround/game-signal-tv/model";
import { whoAmITvModel } from "@partyround/game-who-am-i-tv/model";
import type { GameModeId, Room } from "@partyround/schema";

import { appConfig, pairUrlOf } from "../config/app-config.ts";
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
  ): LiveScreen =>
  (get, room, key) =>
    screenOfSession(roomCardOf(appConfig, room, title), get(session(key)), toGame);

// The room's mode picks which game's display socket to open and which view draws it.
const liveScreens: Readonly<Record<GameModeId, LiveScreen>> = {
  "who-am-i": liveGame(whoAmITvModel.title, displaySessions["who-am-i"].session, (view) =>
    GameStage.WhoAmI({ view }),
  ),
  quiz: liveGame(quizTvModel.title, displaySessions.quiz.session, (view) =>
    GameStage.Quiz({ view }),
  ),
  signal: liveGame(signalTvModel.title, displaySessions.signal.session, (view) =>
    GameStage.Signal({ view }),
  ),
};

const pairedScreenAtom = Atom.family((key: DisplayKey) =>
  Atom.make((get): TvScreen =>
    AsyncResult.match(get(roomAtom(key.roomCode)), {
      onInitial: () => TvScreen.LoadingRoom(),
      onFailure: () => TvScreen.RoomMissing(),
      onSuccess: ({ value: room }) => liveScreens[room.mode](get, room, key),
    }),
  ),
);

/**
 * The live TV: the pairing loop, then the paired room and its display socket, all from the
 * session package's atoms. Nothing here speaks the protocol itself.
 */
export const liveScreenAtom = Atom.make((get): TvScreen =>
  screenOfPairing(get(displayPairingAtom), {
    pairUrlOf: (code) => pairUrlOf(appConfig, code),
    paired: (display, roomCode) => get(pairedScreenAtom(displayKeyOf(display, roomCode))),
  }),
);
