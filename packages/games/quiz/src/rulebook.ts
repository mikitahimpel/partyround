import { type GameRulebook, ROOM_MAX_PLAYERS } from "@partyround/game-core";
import { MIN_PLAYERS } from "./transition";

const RULES = `# Quiz

A host-led trivia round. Everyone answers on their own phone; the host's screen or a paired TV
shows the question and, after it, the correct answer.

## How a round goes

1. The host loads a set of questions (a prepared pack, or AI-drafted from a theme) and,
   optionally, splits the players into teams.
2. Questions are shown one at a time. Every player answers before the quiz moves on.
3. A correct answer scores the question's points (10 unless the question sets its own) for the
   player, or for their team when teams are on.
4. After the last question the round ends with team and player standings; the host can start
   another round with a new set of questions.

## Question types

- **single-select**: one correct option out of several.
- **multi-select**: every correct option must be picked, and nothing else.
- **text-input**: the player types the answer; it is compared case-insensitively with each
  accepted answer, so list the spellings you accept.

## Good questions

- Short enough to read aloud in one breath, with one unambiguous answer.
- Three or four options for select questions; plausible wrong options, no joke options.
- Mix difficulties within a round, easier ones first.
- Add a one-line explanation when the answer is surprising: it is shown after the question.
`;

export const QuizRulebook: GameRulebook = {
  title: "Quiz",
  summary:
    "Trivia rounds answered on every player's phone. Correct answers score points for the " +
    "player or their team; the best score after the last question wins.",
  players: { min: MIN_PLAYERS, max: ROOM_MAX_PLAYERS },
  rules: RULES,
};
