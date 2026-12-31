import { ConnectionState } from "@partyround/client-session";
import { Duration } from "effect";
import { demoSeats, type DemoBeat as GameBeat } from "@partyround/game-sdk/screen";
import { displayedGames, type DisplayedGame } from "../games.ts";

import { type GameStage, type RoomCard, RoomStage, TvScreen } from "../tv-screen.ts";

type GameMoment = GameBeat<GameStage>;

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
// The demo shows and links to the real production origin.
const DEMO_WEB_URL = "https://partyround.day";
const DEMO_SEAT_LIMIT = 8;

const room = ({ title, mode }: DisplayedGame): RoomCard => ({
  name: "Friday night",
  code: "ABCD",
  joinUrl: `${DEMO_WEB_URL}/join/ABCD`,
  gameTitle: title,
  mode,
  seatLimit: DEMO_SEAT_LIMIT,
  // The demo seats only players.
  hostPresents: false,
});

// The demo shows the product working: its connection never drops. The ways a TV loses its
// room have their own looks (status-looks.ts), not a place in the loop someone watches.
const open = ConnectionState.Open();

const inRoom = (card: RoomCard, stage: RoomStage) =>
  TvScreen.InRoom({ room: card, connection: open, stage });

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

const playingBeat = (card: RoomCard, stage: GameMoment): DemoBeat =>
  beat((startedAt) =>
    inRoom(
      card,
      RoomStage.Playing({
        seats: demoSeats,
        game: stage(startedAt),
        timerEndsAt: startedAt + ROUND_TIMER_MS,
      }),
    ),
  );

// A game ends on its podium.
const finishBeats = (card: RoomCard, last: GameMoment): ReadonlyArray<DemoBeat> => [
  beat((startedAt) =>
    inRoom(card, RoomStage.Finished({ seats: demoSeats, game: last(startedAt) })),
  ),
];

const gameBeats = (game: DisplayedGame): ReadonlyArray<DemoBeat> => {
  const card = room(game);
  const last = game.demo[game.demo.length - 1];
  const finish = last === undefined ? [] : finishBeats(card, last);
  return [...lobbyBeats(card), ...game.demo.map((stage) => playingBeat(card, stage)), ...finish];
};

/** Pairing, then a whole game of each mode, start to podium. */
export const demoScript: ReadonlyArray<DemoBeat> = [
  ...pairingBeats,
  ...Object.values(displayedGames).flatMap(gameBeats),
];
