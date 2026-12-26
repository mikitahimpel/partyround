import { Duration } from "effect";

import type { GameView } from "../../games/game-view.ts";
import { quizAnswering, quizAsking, quizRoundOver } from "../../games/quiz/quiz-fixtures.ts";
import { whoAmIGuessing, whoAmIRoundOver } from "../../games/who-am-i/who-am-i-fixtures.ts";
import { DisplayEvent } from "../display-event.ts";
import type { Room, Standing } from "../display-model.ts";
import { FIRST_ARRIVALS, fixtureSeats, standingsOf } from "./fixture-seats.ts";

export type FixtureStep = {
  readonly event: (nowMs: number) => DisplayEvent;
  readonly hold: Duration.Duration;
};

type FixtureGame = {
  readonly room: Room;
  readonly asking: GameView;
  readonly answering: GameView;
  readonly revealed: GameView;
};

const Event = DisplayEvent.cases;
const PAIRING_CODE_LIFETIME = Duration.minutes(5);
const ROUND_DURATION = Duration.seconds(30);
const ROUND_NUMBER = 3;
const ROUND_TOTAL = 8;
const SHORT_HOLD = Duration.seconds(2);
const SCREEN_HOLD = Duration.seconds(6);

export const FIXTURE_PAIR_URL = "https://partyround.app/pair";

const quizRoom: Room = {
  joinCode: "KTZQ",
  joinUrl: "https://partyround.app/j/KTZQ",
  gameTitle: "Quiz",
};

const whoAmIRoom: Room = {
  joinCode: "MOLE",
  joinUrl: "https://partyround.app/j/MOLE",
  gameTitle: "Who Am I",
};

const roundStandings: ReadonlyArray<Standing> = standingsOf([
  ["p-ben", 2400, 800],
  ["p-ana", 2100, 0],
  ["p-chloe", 1900, 600],
  ["p-emil", 1300, 400],
  ["p-dev", 900, 0],
]);

const finalStandings: ReadonlyArray<Standing> = standingsOf([
  ["p-ben", 6200, 0],
  ["p-chloe", 5800, 0],
  ["p-ana", 5100, 0],
  ["p-emil", 3900, 0],
  ["p-dev", 2700, 0],
]);

export function pairingOffered(code: string, nowMs: number): DisplayEvent {
  const expiresAt = nowMs + Duration.toMillis(PAIRING_CODE_LIFETIME);
  return Event.PairingOffered.make({ code, pairUrl: `${FIXTURE_PAIR_URL}/${code}`, expiresAt });
}

function step(hold: Duration.Duration, event: (nowMs: number) => DisplayEvent): FixtureStep {
  return { event, hold };
}

function arrivalSteps(): ReadonlyArray<FixtureStep> {
  const later = fixtureSeats.slice(FIRST_ARRIVALS);
  return later.map((seat) => step(SHORT_HOLD, () => Event.PlayerJoined.make({ seat })));
}

function roundStarted(game: FixtureGame, nowMs: number): DisplayEvent {
  const endsAt = nowMs + Duration.toMillis(ROUND_DURATION);
  const round = { number: ROUND_NUMBER, total: ROUND_TOTAL, startedAt: nowMs, endsAt };
  return Event.RoundStarted.make({ round, view: game.asking });
}

function gameSteps(game: FixtureGame, pairingCode: string): ReadonlyArray<FixtureStep> {
  const seats = fixtureSeats.slice(0, FIRST_ARRIVALS);
  return [
    step(SCREEN_HOLD, (nowMs) => pairingOffered(pairingCode, nowMs)),
    step(SHORT_HOLD, () => Event.Paired.make({ room: game.room, seats })),
    ...arrivalSteps(),
    step(SCREEN_HOLD, (nowMs) => roundStarted(game, nowMs)),
    step(SCREEN_HOLD, () => Event.RoundProgressed.make({ view: game.answering })),
    step(SCREEN_HOLD, () =>
      Event.RoundRevealed.make({ view: game.revealed, standings: roundStandings }),
    ),
    step(SCREEN_HOLD, () => Event.StandingsShown.make({ standings: roundStandings })),
    step(SCREEN_HOLD, () => Event.GameFinished.make({ standings: finalStandings })),
    step(SHORT_HOLD, () => Event.Unpaired.make({})),
  ];
}

const expiredPairing: ReadonlyArray<FixtureStep> = [
  step(SCREEN_HOLD, (nowMs) => pairingOffered("A7K2", nowMs)),
  step(SCREEN_HOLD, () => Event.PairingExpired.make({})),
];

const quizGame: FixtureGame = {
  room: quizRoom,
  asking: quizAsking,
  answering: quizAnswering,
  revealed: quizRoundOver,
};

const whoAmIGame: FixtureGame = {
  room: whoAmIRoom,
  asking: whoAmIGuessing,
  answering: whoAmIGuessing,
  revealed: whoAmIRoundOver,
};

/** One pass through every screen; the fixture source plays it on a loop. */
export const fixtureScript: ReadonlyArray<FixtureStep> = [
  ...expiredPairing,
  ...gameSteps(quizGame, "Q4M8"),
  ...gameSteps(whoAmIGame, "W2P9"),
];
