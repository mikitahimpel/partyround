import { WhoAmIView } from "@partyround/game-who-am-i";
import { seatRow, type Seats } from "@partyround/display-model";

import { watcherModel } from "./board.ts";

/** What the stage is about, after "Who Am I ·" in the header. */
export const whoAmIEyebrow = (view: WhoAmIView): string =>
  WhoAmIView.match(view, {
    Writing: ({ round }) => `Round ${round} · writing`,
    Guessing: (guessing) => {
      const roles = guessing.roles;
      const guessed = roles.filter((role) => role.isGuessed).length;
      return `Round ${guessing.round} · ${guessed} of ${roles.length} guessed`;
    },
    RoundOver: ({ round }) => `Round ${round} · revealed`,
  });

export interface WriterToken {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly lit: boolean;
}

/** Every writer's token, lit once their secret role is in. */
export const writerTokens = (view: WhoAmIView, seats: Seats): ReadonlyArray<WriterToken> => {
  const writers = watcherModel(view, seats).writers;
  return seats.map((seat) => ({
    ...seatRow(seats, seat.playerId),
    lit: writers.includes(seat.playerId),
  }));
};

export const writtenLabel = (tokens: ReadonlyArray<WriterToken>): string =>
  `${tokens.filter((token) => token.lit).length} of ${tokens.length} written`;
