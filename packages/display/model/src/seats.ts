import { findSeat, type Seat } from "@partyround/game-core";

import { playerColor } from "./theme/colors.ts";

export type Seats = ReadonlyArray<Seat>;

const UNKNOWN_PLAYER = "A player";

export const seatName = (seats: Seats, playerId: string): string =>
  findSeat(seats, playerId)?.name ?? UNKNOWN_PLAYER;

export const seatRow = (seats: Seats, playerId: string) => ({
  id: playerId,
  name: seatName(seats, playerId),
  color: playerColor(seats, playerId),
});
