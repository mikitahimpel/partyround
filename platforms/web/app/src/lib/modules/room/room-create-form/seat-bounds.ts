import { MAX_CONTESTANTS, MIN_CONTESTANTS } from "@partyround/game-board";
import { gameFor } from "@partyround/games";
import type { GameModeId } from "@partyround/schema";
import * as m from "$lib/paraglide/messages";

/** How many play, not counting a host who only presents. */
export interface SeatBounds {
  readonly min: number;
  readonly max: number;
}

const DEFAULT_BOUNDS: SeatBounds = { min: 2, max: 20 };

/** Everyone a room holds, its host among them; each game it plays may take fewer. */
export const ROOM_SEATS: SeatBounds = DEFAULT_BOUNDS;

const BOUNDS: Readonly<Record<GameModeId, SeatBounds>> = {
  "who-am-i": DEFAULT_BOUNDS,
  quiz: DEFAULT_BOUNDS,
  board: { min: MIN_CONTESTANTS, max: MAX_CONTESTANTS },
};

export const seatBoundsFor = (mode: GameModeId) => BOUNDS[mode];

/** Whether the game's host presents instead of playing, and so takes a seat of their own. */
export const hostPresents = (mode: GameModeId) => gameFor(mode).host === "presents";

// The room's `maxPlayers` counts every seat; the form counts the players.
const hostSeats = (mode: GameModeId) => (hostPresents(mode) ? 1 : 0);

export const playersIn = (mode: GameModeId, seats: number) => seats - hostSeats(mode);

export const seatsFor = (mode: GameModeId, players: number) => players + hostSeats(mode);

/** The room's seats for a game, kept inside the players its game allows. */
export const clampSeats = (mode: GameModeId, seats: number) => {
  const bounds = seatBoundsFor(mode);
  const players = Math.min(bounds.max, Math.max(bounds.min, playersIn(mode, seats)));
  return seatsFor(mode, players);
};

/** "Up to 8 players and a host" for a room whose host presents, "Up to 8 players" otherwise. */
export const roomCapacityLabel = (mode: GameModeId, seats: number) =>
  hostPresents(mode)
    ? m.room_layout_players_max_host({ count: playersIn(mode, seats) })
    : m.room_layout_players_max({ count: seats });
