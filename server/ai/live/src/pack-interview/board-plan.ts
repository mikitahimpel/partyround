import { Schema } from "effect";
import {
  BOARD_NAME,
  BoardPackContent,
  DEFAULT_BOARD_SIZE,
  MAX_QUESTIONS_PER_THEME,
  MAX_ROUNDS,
  MAX_SPECIALS_PER_ROUND,
  MAX_THEMES_PER_ROUND,
  MIN_QUESTIONS_PER_THEME,
  MIN_THEMES_PER_ROUND,
  questionCountOf,
  roundValues,
  sizeOfSet,
  Special,
  type QuestionSet,
} from "@partyround/game-board";
import { BriefValue } from "@partyround/protocol-library";
import { foldText, type PlanFrame, type PlanGame } from "./plan-game";
import { describeProblems } from "./question-checks";

const SET_TITLE_MAX_LENGTH = 60;
const SET_ID_MAX_LENGTH = 64;
const FALLBACK_SET_ID = "board";
const DEFAULT = DEFAULT_BOARD_SIZE;
// The name of another kind of game in a board's title, which the host would read as a quiz.
const QUIZ_WORDS = /quiz|trivia|виктори|квиз/iu;

const QuestionSpec = Schema.Struct({
  question: Schema.String,
  answer: Schema.String,
  special: Schema.optional(Special),
});
type QuestionSpec = typeof QuestionSpec.Type;

const ThemeSpec = Schema.Struct({
  title: Schema.String,
  questions: Schema.Array(QuestionSpec),
});

const BoardPlanSpec = Schema.Struct({
  rounds: Schema.Array(Schema.Struct({ themes: Schema.Array(ThemeSpec) })),
  // Left out when the host asks for a board without a final.
  final: Schema.optional(
    Schema.Struct({ theme: Schema.String, question: Schema.String, answer: Schema.String }),
  ),
});
type BoardPlanSpec = typeof BoardPlanSpec.Type;

type StoredQuestion = QuestionSet["rounds"][number]["themes"][number]["questions"][number];

const slugOf = (title: string) => {
  const slug = foldText(title)
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SET_ID_MAX_LENGTH);
  return slug === "" ? FALLBACK_SET_ID : slug;
};

const previousQuestions = (previous: BoardPackContent | undefined) =>
  (previous?.set.rounds ?? []).flatMap((round) => round.themes.flatMap((theme) => theme.questions));

// A question keeps its picture across a revision when its wording stays the same.
const pictureOf = (question: string, previous: ReadonlyArray<StoredQuestion>) => {
  const same = previous.find((stored) => foldText(stored.question) === foldText(question));
  return same?.image === undefined ? {} : { image: same.image };
};

const questionOf = (
  spec: QuestionSpec,
  special: boolean,
  previous: ReadonlyArray<StoredQuestion>,
) => ({
  question: spec.question.trim(),
  answer: spec.answer.trim(),
  ...pictureOf(spec.question, previous),
  ...(special && spec.special !== undefined ? { special: spec.special } : {}),
});

// The model may mark too many specials; the first few in reading order stay special.
const roundOf = (
  round: BoardPlanSpec["rounds"][number],
  previous: ReadonlyArray<StoredQuestion>,
) => {
  let specials = 0;
  const keepSpecial = (spec: QuestionSpec) => {
    if (spec.special === undefined || specials >= MAX_SPECIALS_PER_ROUND) return false;
    specials += 1;
    return true;
  };
  return {
    themes: round.themes.slice(0, MAX_THEMES_PER_ROUND).map((theme) => ({
      title: theme.title.trim(),
      questions: theme.questions
        .slice(0, MAX_QUESTIONS_PER_THEME)
        .map((question) => questionOf(question, keepSpecial(question), previous)),
    })),
  };
};

type FinalSpec = NonNullable<BoardPlanSpec["final"]>;

const finalOf = (spec: FinalSpec, previous: BoardPackContent | undefined) => {
  const before = previous?.set.final;
  const image = before?.image;
  const same = before !== undefined && foldText(before.question) === foldText(spec.question);
  return {
    theme: spec.theme.trim(),
    question: spec.question.trim(),
    answer: spec.answer.trim(),
    ...(same && image !== undefined ? { image } : {}),
  };
};

const setOf = (spec: BoardPlanSpec, frame: PlanFrame, previous?: BoardPackContent) => {
  const title = frame.title.trim().slice(0, SET_TITLE_MAX_LENGTH).trim();
  const questions = previousQuestions(previous);
  return {
    id: previous?.set.id ?? slugOf(title),
    title,
    locale: frame.language,
    rounds: spec.rounds.slice(0, MAX_ROUNDS).map((round) => roundOf(round, questions)),
    ...(spec.final === undefined ? {} : { final: finalOf(spec.final, previous) }),
  };
};

const describe = (content: BoardPackContent): BoardPlanSpec => ({
  rounds: content.set.rounds.map((round) => ({
    themes: round.themes.map((theme) => ({
      title: theme.title,
      questions: theme.questions.map((question) => ({
        question: question.question,
        answer: question.answer,
        ...(question.special === undefined ? {} : { special: question.special }),
      })),
    })),
  })),
  ...(content.set.final === undefined
    ? {}
    : {
        final: {
          theme: content.set.final.theme,
          question: content.set.final.question,
          answer: content.set.final.answer,
        },
      }),
});

const writtenQuestions = (spec: BoardPlanSpec) => [
  ...spec.rounds.flatMap((round, roundIndex) =>
    round.themes.flatMap((theme) =>
      theme.questions.map((question, row) => ({
        label: `Round ${roundIndex + 1}, theme "${theme.title.trim()}", question ${row + 1}`,
        question: question.question,
      })),
    ),
  ),
  ...(spec.final === undefined ? [] : [{ label: "The final", question: spec.final.question }]),
];

const answersOf = (spec: BoardPlanSpec) => [
  ...spec.rounds.flatMap((round) =>
    round.themes.flatMap((theme) => theme.questions.map((question) => question.answer)),
  ),
  ...(spec.final === undefined ? [] : [spec.final.answer]),
];

const problemsOf = (spec: BoardPlanSpec, frame: PlanFrame) => {
  const labelled = writtenQuestions(spec);
  const answers = answersOf(spec);
  const questions = labelled.map((item, index) => ({
    question: item.question,
    answers: [answers[index] ?? ""],
    options: [],
  }));
  const title = QUIZ_WORDS.test(frame.title)
    ? [`The title "${frame.title}" calls the board a quiz; name its themes or the party.`]
    : [];
  return [...title, ...describeProblems(questions, (index) => labelled[index]?.label ?? "")];
};

const values = (round: number) => roundValues(round, DEFAULT.questions).join(", ");

const LENGTH_BRIEF =
  '- For "length" put the board\'s shape: "rounds", "themes" (a round), "questions" (a theme) ' +
  'as whole numbers, and "final" (true or false). Leave "count" out.';

const lengthOf = (content: BoardPackContent) =>
  BriefValue.cases.BoardSize.make(sizeOfSet(content.set));

export const boardPlan: PlanGame<BoardPlanSpec, BoardPackContent> = {
  spec: BoardPlanSpec,
  content: BoardPackContent,
  fields: [
    `content.rounds: 1 to ${MAX_ROUNDS} rounds. Every round has the same number of themes`,
    `  (${MIN_THEMES_PER_ROUND} to ${MAX_THEMES_PER_ROUND}), and every theme the same number of`,
    `  questions (${MIN_QUESTIONS_PER_THEME} to ${MAX_QUESTIONS_PER_THEME}).`,
    `  A theme has a short title (at most 40 characters, different from the round's other`,
    "  themes) and its questions from easiest to hardest: each row is worth 100 more in round",
    `  one (${values(1)}…), 200 more in round two, 300 more in round three.`,
    "  A question is one sentence (at most 300 characters); answer is the short fact the host",
    "  judges against (at most 120 characters).",
    `  special (optional): "gift" or "bid" on 1 or 2 questions a round, never more than`,
    `  ${MAX_SPECIALS_PER_ROUND}.`,
    "content.final (optional): { theme, question, answer }, a harder question to end the game.",
    "  Leave it out only when the host asks for no final.",
  ].join("\n"),
  size:
    `Unless the host asks for another size, write ${DEFAULT.rounds} rounds of ` +
    `${DEFAULT.themes} themes of ${DEFAULT.questions} questions and the final ` +
    `(${questionCountOf(DEFAULT)} questions). When the host names a size, such as "3 themes of 3 ` +
    'questions", "one round" or "no final", write exactly that and keep the defaults for the ' +
    "rest. Answers must be facts that will not change.",
  lengthBrief: LENGTH_BRIEF,
  lengthOf,
  naming:
    `The game is "${BOARD_NAME.en}", in Russian «${BOARD_NAME.ru}». Call the pack a set for ` +
    `${BOARD_NAME.en} («набор для «${BOARD_NAME.ru}»»), never a quiz or «викторина», and never ` +
    "by a TV show's name. Its title names its themes or the party, not the word quiz.",
  describe,
  problems: problemsOf,
  assemble: (spec, frame, previous) => ({ set: setOf(spec, frame, previous) }),
};
