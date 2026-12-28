import { ConnectionState, CloseReason } from "@partyround/client-session";
import { Duration } from "effect";
import { quizBigScreen } from "@partyround/game-quiz";
import { signalBigScreen } from "@partyround/game-signal";
import { whoAmIBigScreen } from "@partyround/game-who-am-i";
import { demoSeats, type BigScreen, type DemoBeat as GameBeat } from "@partyround/game-sdk/screen";

import { GameStage, type RoomCard, RoomStage, TvScreen } from "../tv-screen.ts";

// Long enough to read a screen from the sofa, short enough that a full loop stays watchable.
export const DEMO_BEAT = Duration.seconds(6);

/** One step of the demo: the screen it shows (built from when it goes on screen) and its hold. */
export interface DemoBeat {
  readonly show: GameBeat<TvScreen>;
  readonly hold: Duration.Duration;
}

const beat = (show: GameBeat<TvScreen>, hold: Duration.Duration = DEMO_BEAT): DemoBeat => ({
  show,
  hold,
});

const PAIRING_CODE = "K7Q2";
const PAIRING_LIFETIME_MS = 5 * 60_000;
const START_COUNTDOWN_MS = 3_000;
const ROUND_TIMER_MS = 30_000;
const RECONNECT_ATTEMPT = 2;
const GAVE_UP_ATTEMPTS = 5;
const DEMO_WEB_URL = "https://partyround.app";
const DEMO_SEAT_LIMIT = 8;

const room = (title: string): RoomCard => ({
  name: "Friday night",
  code: "ABCD",
  joinUrl: `${DEMO_WEB_URL}/join/ABCD`,
  gameTitle: title,
  seatLimit: DEMO_SEAT_LIMIT,
});

const open = ConnectionState.Open();
const gaveUp = CloseReason.GaveUp({ attempts: GAVE_UP_ATTEMPTS });

const inRoom = (card: RoomCard, stage: RoomStage, connection: ConnectionState = open) =>
  TvScreen.InRoom({ room: card, connection, stage });

const pairingBeats: ReadonlyArray<DemoBeat> = [
  beat(() => TvScreen.Starting()),
  beat((startedAt) =>
    TvScreen.Pairing({
      code: PAIRING_CODE,
      pairUrl: `${DEMO_WEB_URL}/app/pair?code=${PAIRING_CODE}`,
      expiresAt: startedAt + PAIRING_LIFETIME_MS,
    }),
  ),
];

const ARRIVALS = [1, 3, demoSeats.length];

// The countdown beat ends as the count runs out, the way the server starts the game.
const lobbyBeats = (card: RoomCard): ReadonlyArray<DemoBeat> => [
  ...ARRIVALS.map((count) =>
    beat(() => inRoom(card, RoomStage.Lobby({ seats: demoSeats.slice(0, count) }))),
  ),
  beat(
    (startedAt) =>
      inRoom(
        card,
        RoomStage.Starting({ seats: demoSeats, startsAt: startedAt + START_COUNTDOWN_MS }),
      ),
    Duration.millis(START_COUNTDOWN_MS),
  ),
];

const playingBeat = <View>(
  card: RoomCard,
  view: GameBeat<View>,
  toGame: (view: View) => GameStage,
): DemoBeat =>
  beat((startedAt) =>
    inRoom(
      card,
      RoomStage.Playing({
        seats: demoSeats,
        game: toGame(view(startedAt)),
        timerEndsAt: startedAt + ROUND_TIMER_MS,
      }),
    ),
  );

// The last beat of a game also shows a dropped connection, then the podium.
const finishBeats = <View>(
  card: RoomCard,
  last: GameBeat<View>,
  toGame: (view: View) => GameStage,
): ReadonlyArray<DemoBeat> => [
  beat((startedAt) =>
    inRoom(
      card,
      RoomStage.Playing({ seats: demoSeats, game: toGame(last(startedAt)), timerEndsAt: null }),
      ConnectionState.Reconnecting({ attempt: RECONNECT_ATTEMPT }),
    ),
  ),
  beat((startedAt) =>
    inRoom(card, RoomStage.Finished({ seats: demoSeats, game: toGame(last(startedAt)) })),
  ),
];

const gameBeats = <View>(
  game: BigScreen<View>,
  toGame: (view: View) => GameStage,
): ReadonlyArray<DemoBeat> => {
  const card = room(game.title);
  const last = game.demo[game.demo.length - 1];
  const finish = last === undefined ? [] : finishBeats(card, last, toGame);
  return [
    ...lobbyBeats(card),
    ...game.demo.map((beat) => playingBeat(card, beat, toGame)),
    ...finish,
  ];
};

const revokedBeats: ReadonlyArray<DemoBeat> = [
  beat(() =>
    inRoom(
      room(quizBigScreen.title),
      RoomStage.Waiting(),
      ConnectionState.Closed({ reason: gaveUp }),
    ),
  ),
  beat(() => TvScreen.Revoked()),
  beat(() => TvScreen.CodeExpired()),
];

/** Pairing, then a whole game of each mode, then the ways a TV loses its room. */
export const demoScript: ReadonlyArray<DemoBeat> = [
  ...pairingBeats,
  ...gameBeats(quizBigScreen, (view) => GameStage.Quiz({ view })),
  ...gameBeats(whoAmIBigScreen, (view) => GameStage.WhoAmI({ view })),
  ...gameBeats(signalBigScreen, (view) => GameStage.Signal({ view })),
  ...revokedBeats,
];
