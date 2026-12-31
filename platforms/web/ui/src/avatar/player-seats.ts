import { getContext, setContext } from "svelte";
import { playerColors } from "@partyround/tokens";

const SEATS_KEY = Symbol("player-seats");

// The order seats take the palette's colours (1-based token numbers): the two blues (4, 5) and
// the two greens (3, 7) are kept apart, so a room of up to six never shows a near-twin pair.
const SEAT_COLOR_ORDER = [1, 2, 3, 5, 6, 8, 4, 7] as const;

type SeatNames = () => ReadonlyArray<string>;

/**
 * Gives every avatar below a room's seating, by name in seat order, so each player wears their
 * seat's colour: no two players in a room share one while there are colours to go round.
 */
export const providePlayerSeats = (names: SeatNames): void => {
  setContext(SEATS_KEY, names);
};

/**
 * Reads the room's seating once, at component setup: the returned lookup gives a name's seat
 * colour, or undefined outside a room or for a name not seated in it.
 */
export const seatColors = (): ((name: string) => string | undefined) => {
  const names = getContext<SeatNames | undefined>(SEATS_KEY);
  return (name) => {
    const seat = names?.().indexOf(name) ?? -1;
    if (seat < 0) return undefined;
    const color =
      SEAT_COLOR_ORDER[seat % SEAT_COLOR_ORDER.length] ?? (seat % playerColors.length) + 1;
    return `var(--color-player-${color})`;
  };
};
