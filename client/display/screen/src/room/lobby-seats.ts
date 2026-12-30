import { Data } from "effect";
import type { Seat } from "@partyround/game-sdk";

/** One chip in the lobby's seat row. */
export type SeatSlot = Data.TaggedEnum<{
  Taken: { readonly seat: Seat };
  Open: {};
  More: { readonly count: number };
}>;
export const SeatSlot = Data.taggedEnum<SeatSlot>();

// Five chips and the host's note fill the row at 1920 pt; more would wrap below the frame.
export const SEAT_ROW_SLOTS = 5;
// A couple of open seats say "there is room"; a row of them would crowd out the host's note.
const MAX_OPEN_SLOTS = 2;

const openSlots = (count: number) => Array.from({ length: count }, () => SeatSlot.Open());

/** The seats the lobby counts: everyone but a host who only presents. */
export const playerSeatsOf = (
  seats: ReadonlyArray<Seat>,
  hostPresents: boolean,
): ReadonlyArray<Seat> => (hostPresents ? seats.filter((seat) => seat.role !== "host") : seats);

/** Who is in, then a few open seats, within one row: a crowd ends in a "+3" chip. */
export const seatSlotsOf = (
  seats: ReadonlyArray<Seat>,
  seatLimit: number,
): ReadonlyArray<SeatSlot> => {
  if (seats.length > SEAT_ROW_SLOTS) {
    const shown = seats.slice(0, SEAT_ROW_SLOTS - 1);
    const more = SeatSlot.More({ count: seats.length - shown.length });
    return [...shown.map((seat) => SeatSlot.Taken({ seat })), more];
  }
  const free = Math.max(Math.min(seatLimit, SEAT_ROW_SLOTS) - seats.length, 0);
  const open = Math.min(free, MAX_OPEN_SLOTS);
  return [...seats.map((seat) => SeatSlot.Taken({ seat })), ...openSlots(open)];
};
