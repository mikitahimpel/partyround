import { Schema } from "effect";
import {
  BoardPackContent,
  MAX_SPECIALS_PER_ROUND,
  QUESTIONS_PER_THEME,
  ROUND_VALUES,
  Special,
  THEMES_PER_ROUND,
  type QuestionSet,
} from "@partyround/game-board";
import { foldText, type PlanFrame, type PlanGame } from "./plan-game";

const ROUNDS = 2;
const SET_TITLE_MAX_LENGTH = 60;
const SET_ID_MAX_LENGTH = 64;
const FALLBACK_SET_ID = "board";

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
  final: Schema.Struct({ theme: Schema.String, question: Schema.String, answer: Schema.String }),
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
    themes: round.themes.slice(0, THEMES_PER_ROUND).map((theme) => ({
      title: theme.title.trim(),
      questions: theme.questions
        .slice(0, QUESTIONS_PER_THEME)
        .map((question) => questionOf(question, keepSpecial(question), previous)),
    })),
  };
};

const finalOf = (spec: BoardPlanSpec["final"], previous: BoardPackContent | undefined) => {
  const image = previous?.set.final.image;
  const same =
    previous !== undefined && foldText(previous.set.final.question) === foldText(spec.question);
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
    rounds: spec.rounds.slice(0, ROUNDS).map((round) => roundOf(round, questions)),
    final: finalOf(spec.final, previous),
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
  final: {
    theme: content.set.final.theme,
    question: content.set.final.question,
    answer: content.set.final.answer,
  },
});

export const boardPlan: PlanGame<BoardPlanSpec, BoardPackContent> = {
  spec: BoardPlanSpec,
  content: BoardPackContent,
  fields: [
    `content.rounds: exactly ${ROUNDS} rounds, each with exactly ${THEMES_PER_ROUND} themes.`,
    `  A theme has a short title (at most 40 characters, different from the round's other`,
    `  themes) and exactly ${QUESTIONS_PER_THEME} questions from easiest to hardest: they are`,
    `  worth ${ROUND_VALUES[1].join(", ")} in round one`,
    `  and ${ROUND_VALUES[2].join(", ")} in round two.`,
    "  A question is one sentence (at most 300 characters); answer is the short fact the host",
    "  judges against (at most 120 characters).",
    `  special (optional): "gift" or "bid" on 1 or 2 questions a round, never more than`,
    `  ${MAX_SPECIALS_PER_ROUND}.`,
    "content.final: { theme, question, answer }, a harder question to end the game.",
  ].join("\n"),
  size:
    `Always write the whole board: ${ROUNDS} rounds of ${THEMES_PER_ROUND} themes of ` +
    `${QUESTIONS_PER_THEME} questions, and the final. Answers must be facts that will not change.`,
  describe,
  assemble: (spec, frame, previous) => ({ set: setOf(spec, frame, previous) }),
};
