import { Schema } from "effect";
import { defineContent } from "@partyround/game-sdk";
import {
  MAX_QUESTIONS_PER_THEME,
  MAX_ROUNDS,
  MAX_SPECIALS_PER_ROUND,
  MAX_THEMES_PER_ROUND,
  MIN_QUESTIONS_PER_THEME,
  MIN_THEMES_PER_ROUND,
  QUESTIONS_PER_THEME,
  ROUNDS,
  THEMES_PER_ROUND,
  questionCountOf,
} from "./rules";
import { BoardAction } from "./schema/action";
import { QuestionSet, QuestionSetInput, sizeOfSet } from "./schema/question-set";
import { HostMode } from "./schema/state";

export const BoardPackContent = Schema.Struct({ set: QuestionSet });
export const BoardPackInput = Schema.Struct({ set: QuestionSetInput });
export type BoardPackContent = typeof BoardPackContent.Type;

// Who judges this round: a person (the default) or nobody (docs/board-hostless.md).
export const BoardRoundSettings = Schema.Struct({ host: Schema.optional(HostMode) });
export type BoardRoundSettings = typeof BoardRoundSettings.Type;

export const toConfigure = (
  content: BoardPackContent,
  settings: BoardRoundSettings = {},
): ReadonlyArray<BoardAction> => [
  BoardAction.cases.PickSet.make({
    set: content.set,
    ...(settings.host === undefined ? {} : { host: settings.host }),
  }),
];

/** How many questions a pack holds, the final included. */
const summarize = (content: BoardPackContent) => ({
  count: questionCountOf(sizeOfSet(content.set)),
  unit: "questions",
});

const DEFAULT_SHAPE = `${ROUNDS} rounds of ${THEMES_PER_ROUND} themes of ${QUESTIONS_PER_THEME} questions`;
const SIZE_RANGE =
  `1 to ${MAX_ROUNDS} rounds, ${MIN_THEMES_PER_ROUND} to ${MAX_THEMES_PER_ROUND} themes a ` +
  `round, ${MIN_QUESTIONS_PER_THEME} to ${MAX_QUESTIONS_PER_THEME} questions a theme`;

export const authoringGuide = `A game on a board of themes, led by a host. Players pick a cell
(a theme and a value), the question appears for everyone, and the first to buzz answers aloud;
the host judges. Right adds the value, wrong takes it off. Rounds of boards, then usually a final
question that players with points wager on.

A pack is one question set:
- id: a short slug such as "movies"; title: the set's name, at most 60 characters.
- locale: "en" or "ru", the language of every word.
- rounds: ${DEFAULT_SHAPE}, unless the host asks for another size: ${SIZE_RANGE}.
  Every round has the same number of themes and every theme the same number of questions.
  A theme has a title (at most 40 characters, distinct within the round).
- A question's value comes from its position: 100, 200, 300… in round one, 200, 400, 600… in
  round two and 300, 600, 900… in round three, so order each theme from easiest to hardest.
- Each question: question (one sentence, at most 300 characters), answer (the short answer the
  host judges against, at most 120 characters), optional aliases (up to 8 other spellings a
  player may type, such as a surname alone, for a game without a host), optional image ({ imageId, alt } from
  upload_image or { generate: "<prompt>", alt }), optional special: "gift" (the player in control
  hands it to another player) or "bid" (players bid for it). At most ${MAX_SPECIALS_PER_ROUND}
  specials a round; 1 or 2 is usual.
- final (optional, present unless the host asks for no final): { theme, question, answer,
  image? }, a harder question everyone can attempt after the last round.
Answers must be facts that will not change. Avoid trick questions.`;

export const BoardContent = defineContent({
  id: "board",
  content: BoardPackContent,
  input: BoardPackInput,
  settings: BoardRoundSettings,
  authoringGuide,
  toConfigure,
  summarize,
});
