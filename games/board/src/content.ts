import { Schema } from "effect";
import { defineContent } from "@partyround/game-sdk";
import {
  MAX_SPECIALS_PER_ROUND,
  QUESTIONS_PER_THEME,
  ROUND_VALUES,
  THEMES_PER_ROUND,
} from "./rules";
import { BoardAction } from "./schema/action";
import { QuestionSet, QuestionSetInput } from "./schema/question-set";

export const BoardPackContent = Schema.Struct({ set: QuestionSet });
export const BoardPackInput = Schema.Struct({ set: QuestionSetInput });
export type BoardPackContent = typeof BoardPackContent.Type;

export const BoardRoundSettings = Schema.Struct({});
export type BoardRoundSettings = typeof BoardRoundSettings.Type;

export const toConfigure = (content: BoardPackContent): ReadonlyArray<BoardAction> => [
  BoardAction.cases.PickSet.make({ set: content.set }),
];

const QUESTIONS_PER_ROUND = THEMES_PER_ROUND * QUESTIONS_PER_THEME;
const ROUNDS = 2;
const FINAL_QUESTIONS = 1;
// Every set fills both boards and the final, so its size never varies.
const BOARD_SET_SIZE = {
  count: QUESTIONS_PER_ROUND * ROUNDS + FINAL_QUESTIONS,
  unit: "questions",
} as const;

export const authoringGuide = `A game on a board of themes, led by a host. Players pick a cell
(a theme and a value), the question appears for everyone, and the first to buzz answers aloud;
the host judges. Right adds the value, wrong takes it off. Two rounds, then a final question that
players with points wager on.

A pack is one question set:
- id: a short slug such as "movies"; title: the set's name, at most 60 characters.
- locale: "en" or "ru", the language of every word.
- rounds: exactly 2 rounds, each of exactly ${THEMES_PER_ROUND} themes with a title (at most 40
  characters, distinct within the round) and exactly ${QUESTIONS_PER_THEME} questions.
- A question's value comes from its position: ${ROUND_VALUES[1].join(", ")} in round one and
  ${ROUND_VALUES[2].join(", ")} in round two, so order each theme from easiest to hardest.
- Each question: question (one sentence, at most 300 characters), answer (the short answer the
  host judges against, at most 120 characters), optional image ({ imageId, alt } from
  upload_image or { generate: "<prompt>", alt }), optional special: "gift" (the player in control
  hands it to another player) or "bid" (players bid for it). At most ${MAX_SPECIALS_PER_ROUND}
  specials a round; 1 or 2 is usual.
- final: { theme, question, answer, image? }, a harder question everyone can attempt.
Answers must be facts that will not change. Avoid trick questions.`;

export const BoardContent = defineContent({
  id: "board",
  content: BoardPackContent,
  input: BoardPackInput,
  settings: BoardRoundSettings,
  authoringGuide,
  toConfigure,
  summarize: () => BOARD_SET_SIZE,
  fixedSize: BOARD_SET_SIZE,
});
