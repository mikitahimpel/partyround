import type { GameRulebook } from "@partyround/game-sdk";
import { BID_NAME, BOARD_NAME, GIFT_NAME } from "./name";
import {
  EARLY_PRESS_LOCKOUT_MS,
  MAX_CONTESTANTS,
  MAX_SPECIALS_PER_ROUND,
  MIN_CONTESTANTS,
  MAX_QUESTIONS_PER_THEME,
  MAX_ROUNDS,
  MAX_THEMES_PER_ROUND,
  MIN_QUESTIONS_PER_THEME,
  MIN_THEMES_PER_ROUND,
  QUESTIONS_PER_THEME,
  ROUNDS,
  THEMES_PER_ROUND,
  roundValues,
} from "./rules";

const name = BOARD_NAME.en;
const gift = GIFT_NAME.en;
const bid = BID_NAME.en;
const values = (round: number) => roundValues(round, QUESTIONS_PER_THEME).join(", ");

const RULES = `# ${name}

A quiz on a board of themes. The room's host presents and judges; ${MIN_CONTESTANTS}–${MAX_CONTESTANTS}
players race to answer on their phones, which work as buzzers. The TV shows the board.

## How a round goes

1. A board has themes of questions, by default ${THEMES_PER_ROUND} themes of ${QUESTIONS_PER_THEME} over
   ${ROUNDS} rounds and a final. A pack may choose ${MIN_THEMES_PER_ROUND}–${MAX_THEMES_PER_ROUND} themes,
   ${MIN_QUESTIONS_PER_THEME}–${MAX_QUESTIONS_PER_THEME} questions a theme, 1–${MAX_ROUNDS} rounds, and
   whether to end on the final. Round one is worth ${values(1)}; round two ${values(2)}.
2. The player in control picks a cell. The first pick of the game goes to a random player.
3. The question appears on every screen while the host reads it out. The buzzers open after a
   short pause; pressing before they open locks that player out for
   ${EARLY_PRESS_LOCKOUT_MS / 1000} second.
4. The first to buzz answers aloud and the host judges. A right answer adds the value and gives
   that player control. A wrong one takes the value off and reopens the buzzers to the others.
5. If nobody answers in time, the host reveals the answer.

## Special cells

- **${gift}**: the player in control must hand the question to another player, who answers alone.
- **${bid}**: every player bids in secret, from the cell's value up to their score. The highest bid
  answers alone for that amount; if everyone passes, the player in control answers for the value.

A round has at most ${MAX_SPECIALS_PER_ROUND} special cells.

## The final

When the pack has one: one theme. Players with points wager any part of their score in secret, then type an answer. The
host judges each answer: right wins the wager, wrong loses it. Scores can go below zero. The
highest score after the final wins.

## Good question sets

- Themes are short and clear; questions in a theme get harder as the value grows.
- Every question has one answer the host can judge at a glance.
- Write everything in the set's language.
`;

export const BoardRulebook: GameRulebook = {
  title: name,
  summary:
    "Players pick questions from a board of themes and buzz in to answer; the host judges, and " +
    "the highest score after the final wins.",
  players: { min: MIN_CONTESTANTS, max: MAX_CONTESTANTS },
  rules: RULES,
};
