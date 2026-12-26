import type { Seat, Standing } from "../display-model.ts";

function seat(playerId: string, name: string, role: Seat["role"] = "guest"): Seat {
  return { playerId, name, role, presence: "online", readiness: "ready" };
}

export const fixtureSeats: ReadonlyArray<Seat> = [
  seat("p-ana", "Ana", "host"),
  seat("p-ben", "Ben"),
  seat("p-chloe", "Chloé"),
  seat("p-dev", "Dev"),
  seat("p-emil", "Emil"),
];

export const FIRST_ARRIVALS = 2;

type ScoreRow = readonly [playerId: string, score: number, gained: number];

export function standingsOf(rows: ReadonlyArray<ScoreRow>): ReadonlyArray<Standing> {
  return rows.map(([playerId, score, gained]) => ({ playerId, score, gained }));
}
