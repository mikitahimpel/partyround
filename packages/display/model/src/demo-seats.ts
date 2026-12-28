import type { Seat } from "@partyround/game-core";

type SeatInput = readonly [playerId: string, name: string];

const DEMO_PLAYERS: ReadonlyArray<SeatInput> = [
  ["p-ana", "Ana"],
  ["p-ben", "Ben"],
  ["p-chloe", "Chloé"],
  ["p-dev", "Dev"],
  ["p-emi", "Emi"],
];

const toSeat = ([playerId, name]: SeatInput, index: number): Seat => ({
  playerId,
  name,
  role: index === 0 ? "host" : "guest",
  presence: "online",
  readiness: "ready",
});

/** The table every demo plays at; game demos refer to these player ids. */
export const demoSeats: ReadonlyArray<Seat> = DEMO_PLAYERS.map(toSeat);

export const demoPlayerIds = demoSeats.map((seat) => seat.playerId);
