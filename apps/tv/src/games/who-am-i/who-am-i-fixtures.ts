import type { Role } from "@partyround/schema";

import { GameView } from "../game-view.ts";

const ROUND = 1;
const GUESSER_POSITION = 2;

type Card = readonly [author: string, holder: string, name: string, guessed: boolean];

const cards: ReadonlyArray<Card> = [
  ["p-emil", "p-ana", "Frida Kahlo", false],
  ["p-ana", "p-ben", "Pikachu", true],
  ["p-ben", "p-chloe", "Sherlock Holmes", false],
  ["p-chloe", "p-dev", "Cleopatra", false],
  ["p-dev", "p-emil", "Darth Vader", true],
];

// The display only ever sees names that were already guessed, as `projectDisplay` sends them.
function roles(everyNameVisible: boolean): ReadonlyArray<Role> {
  return cards.map(([createdBy, createdTo, name, isGuessed], position) => ({
    createdBy,
    createdTo,
    name: everyNameVisible || isGuessed ? name : null,
    position,
    round: ROUND,
    isGuessed,
  }));
}

export const whoAmIGuessing = GameView.cases.WhoAmI.make({
  view: { _tag: "Guessing", round: ROUND, roles: roles(false), turn: GUESSER_POSITION },
});

export const whoAmIRoundOver = GameView.cases.WhoAmI.make({
  view: { _tag: "RoundOver", round: ROUND, roles: roles(true) },
});
