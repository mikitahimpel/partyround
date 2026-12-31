import { getContext, setContext } from "svelte";
import { playerColors } from "@partyround/tokens";

const SEATS_KEY = Symbol("player-seats");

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
    return `var(--color-player-${(seat % playerColors.length) + 1})`;
  };
};
