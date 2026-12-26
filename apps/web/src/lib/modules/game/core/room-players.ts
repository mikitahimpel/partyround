import { findSeat, onlineSeats, type Seat } from "@partyround/game-core";
import type { Player } from "@partyround/schema";

const MINIMUM_PLAYERS = 2;

const toPlayer = (seat: Seat): Player => ({
  userId: seat.playerId,
  displayName: seat.name,
  isAdmin: seat.role === "host",
  status: seat.readiness === "ready" ? "ready" : "not-ready",
});

export const playersOf = (seats: ReadonlyArray<Seat>): ReadonlyArray<Player> =>
  onlineSeats(seats).map(toPlayer);

export const isHostOf = (seats: ReadonlyArray<Seat>, playerId: string) =>
  findSeat(seats, playerId)?.role === "host";

export const isReadyIn = (seats: ReadonlyArray<Seat>, playerId: string) =>
  findSeat(seats, playerId)?.readiness === "ready";

export const everyoneReady = (seats: ReadonlyArray<Seat>) => {
  const online = onlineSeats(seats);
  return online.length >= MINIMUM_PLAYERS && online.every((seat) => seat.readiness === "ready");
};
