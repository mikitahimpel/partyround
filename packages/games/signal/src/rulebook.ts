import type { GameRulebook } from "@partyround/game-core";
import {
  CANDIDATES_PER_ROUND,
  CLUES_PER_ROUND,
  GRID_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "./rules";

const RULES = `# Signal

A word-association game. One player sends a secret word with three clues; everyone else races to
spot it.

## How a round goes

1. Each round one player is the **Sender**. They see ${CANDIDATES_PER_ROUND} candidate words
   from the deck, one of them marked as the secret word.
2. The Sender picks ${CLUES_PER_ROUND} clues from a grid of ${GRID_SIZE} clue words, in order.
3. The clues are revealed one by one. Guessers lock in the candidate they think is the secret.
   Locking after the first clue scores 3, after the second 2, after the third 1.
4. The Sender scores 1 for every guesser who found the word, plus a bonus when someone found it
   on the first clue.
5. Everyone takes a turn as the Sender; the host picks how many cycles to play.

## Decks

A deck has a title, a language, candidate words (the secrets) and clue words (the grid). Every
word is distinct, ignoring case.

## Good decks

- Candidates are concrete, everyday nouns from one theme, so a round's six can be told apart.
- Clues are broad associations (colours, places, feelings, actions) that fit several candidates
  each: the fun is in combining three of them.
- Keep words short (one or two words) and in the deck's language.
`;

export const SignalRulebook: GameRulebook = {
  title: "Signal",
  summary:
    "The Sender picks three clues for a secret word hidden among six; guessers who lock the " +
    "right word earlier score more.",
  players: { min: MIN_PLAYERS, max: MAX_PLAYERS },
  rules: RULES,
};
