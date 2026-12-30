import { type GameRulebook, ROOM_MAX_PLAYERS } from "@partyround/game-sdk";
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
4. **A team answers once.** The first of its members to answer answers for the whole team, and
   the others' phones show that their team has answered. A team scores a question at most once,
   so a team of four has no edge over a team of three: agree on the answer before tapping.
5. After the last question the round ends with team and player standings; the host can start
   another round with a new set of questions.

## Topic-grid rounds

A round can be played as a topic grid («Сетка тем» in Russian; a round setting, off by default).
Every question then needs a theme (category) and a price (points).

1. The host's screen and the TV show the grid: a column per theme, a square per price. A pack
   with several rounds shows one round's grid at a time.
2. One side has the pick: a team, or a player when there are no teams. Any member of that team
   picks a square on their phone. The host can pick for anyone, for example when that team is
   stuck.
3. The question opens to everyone and is answered as usual, one answer per team.
4. A correct answer from the side that picked scores the full price; a correct answer from any
   other side scores half of it, rounded down. A wrong answer scores nothing: there are no
   penalties, so everyone always answers.
5. The square goes dark and the pick passes to the next side in turn, whatever the answer was.
6. When the grid is empty, the round ends with the standings; the host starts the next round
   and the pick carries on from where it was.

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
    "player or their team, one answer per team; a topic-grid round lets teams take turns picking a " +
    "theme and a price. The best score after the last question wins.",
  players: { min: MIN_PLAYERS, max: ROOM_MAX_PLAYERS },
  rules: RULES,
};
