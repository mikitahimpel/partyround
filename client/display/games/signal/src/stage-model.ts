import { CLUES_PER_ROUND, LOCK_POINTS, SignalView } from "@partyround/game-signal";
import { seatName, seatRow, type Seats } from "@partyround/display-model";

type Round = Extract<SignalView, { readonly _tag: "Sending" }>["round"];
type RoundOver = Extract<SignalView, { readonly _tag: "RoundOver" }>;

const roundLabel = (round: Round) => `Round ${round.number} of ${round.totalRounds}`;

/** What the stage is about, after "Signal ·" in the header. */
export const signalEyebrow = (view: SignalView): string =>
  SignalView.match(view, {
    Choosing: () => "Choosing a deck",
    Sending: ({ round }) => roundLabel(round),
    Revealing: ({ round, shown }) => `${roundLabel(round)} · clue ${shown} of ${CLUES_PER_ROUND}`,
    RoundOver: ({ round }) => `${roundLabel(round)} · answer`,
    GameOver: () => "Game over",
  });

/** "Ana +3 · Ben +2", or a line for a round nobody scored in. */
export const awardLine = (view: RoundOver, seats: Seats): string => {
  const scored = view.awards.filter((award) => award.points > 0);
  if (scored.length === 0) {
    return "Nobody found it this time";
  }
  return scored.map((award) => `${seatName(seats, award.playerId)} +${award.points}`).join(" · ");
};

export interface GuesserToken {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly lit: boolean;
}

type Guessing = Extract<SignalView, { readonly _tag: "Sending" | "Revealing" }>;

const lockedIds = (view: Guessing): ReadonlyArray<string> =>
  view._tag === "Revealing" ? view.locks.map((lock) => lock.playerId) : [];

/** Everyone but the sender, lit once they lock in a guess. */
export const guesserTokens = (view: Guessing, seats: Seats): ReadonlyArray<GuesserToken> => {
  const locked = lockedIds(view);
  return seats
    .filter((seat) => seat.playerId !== view.round.senderId)
    .map((seat) => ({
      ...seatRow(seats, seat.playerId),
      lit: locked.includes(seat.playerId),
    }));
};

export const lockedLabel = (tokens: ReadonlyArray<GuesserToken>): string =>
  `${tokens.filter((token) => token.lit).length} of ${tokens.length} locked in`;

/** One card per clue the sender may give, in the order they are dealt. */
export const clueSlots: ReadonlyArray<number> = Array.from(
  { length: CLUES_PER_ROUND },
  (_, index) => index,
);

/** What locking in after this clue is worth: each clue dealt makes the guess cheaper. */
export const cluePointsFor = (slot: number): number =>
  LOCK_POINTS[(slot + 1) as keyof typeof LOCK_POINTS] ?? 0;
