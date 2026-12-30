import { Schema } from "effect";
import { ImageInput, ImageRef } from "@partyround/schema";
import { MAX_SPECIALS_PER_ROUND, QUESTIONS_PER_THEME, THEMES_PER_ROUND } from "../rules";

const SET_ID_MAX_LENGTH = 64;
const SET_TITLE_MAX_LENGTH = 60;
const THEME_MAX_LENGTH = 40;
const QUESTION_MAX_LENGTH = 300;
const ANSWER_MAX_LENGTH = 120;

const text = (maximum: number) =>
  Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(maximum));

export const SetLocale = Schema.Literals(["en", "ru"]);
export type SetLocale = typeof SetLocale.Type;

/** A cell that does not go to the buzzers: handed to another player, or bid for. */
export const Special = Schema.Literals(["gift", "bid"]);
export type Special = typeof Special.Type;

export const ThemeTitle = text(THEME_MAX_LENGTH);
export const QuestionText = text(QUESTION_MAX_LENGTH);
export const AnswerText = text(ANSWER_MAX_LENGTH);

const fold = (value: string) => value.trim().toLocaleLowerCase();

type RoundShape = {
  readonly themes: ReadonlyArray<{
    readonly title: string;
    readonly questions: ReadonlyArray<{ readonly special?: Special | undefined }>;
  }>;
};

const specialCount = (round: RoundShape) =>
  round.themes.flatMap((theme) => theme.questions).filter((question) => question.special).length;

const roundIssues = (round: RoundShape): ReadonlyArray<Schema.FilterIssue> => {
  const issues: Array<Schema.FilterIssue> = [];
  const titles = round.themes.map((theme) => fold(theme.title));
  if (new Set(titles).size !== titles.length) {
    issues.push({ path: ["themes"], issue: "Every theme in a round needs its own title" });
  }
  if (specialCount(round) > MAX_SPECIALS_PER_ROUND) {
    const issue = `A round has at most ${MAX_SPECIALS_PER_ROUND} special questions`;
    issues.push({ path: ["themes"], issue });
  }
  return issues;
};

// Stored sets hold `ImageRef`s; authored ones may still ask for a `{ generate }` picture.
const makeSetSchemas = <Image extends Schema.Top>(image: Image) => {
  const question = Schema.Struct({
    question: QuestionText,
    answer: AnswerText,
    image: Schema.optional(image),
    special: Schema.optional(Special),
  });
  const theme = Schema.Struct({
    title: ThemeTitle,
    questions: Schema.Array(question).check(
      Schema.isBetweenLength(QUESTIONS_PER_THEME, QUESTIONS_PER_THEME),
    ),
  });
  const round = Schema.Struct({
    themes: Schema.Array(theme).check(Schema.isBetweenLength(THEMES_PER_ROUND, THEMES_PER_ROUND)),
  }).check(Schema.makeFilter(roundIssues));
  const final = Schema.Struct({
    theme: ThemeTitle,
    question: QuestionText,
    answer: AnswerText,
    image: Schema.optional(image),
  });
  const set = Schema.Struct({
    id: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(SET_ID_MAX_LENGTH)),
    title: text(SET_TITLE_MAX_LENGTH),
    locale: SetLocale,
    rounds: Schema.Tuple([round, round]),
    final,
  });
  return { question, theme, round, final, set };
};

const stored = makeSetSchemas(ImageRef);

export const BoardQuestion = stored.question;
export type BoardQuestion = typeof BoardQuestion.Type;

export const BoardTheme = stored.theme;
export type BoardTheme = typeof BoardTheme.Type;

export const BoardRound = stored.round;
export type BoardRound = typeof BoardRound.Type;

export const FinalQuestion = stored.final;
export type FinalQuestion = typeof FinalQuestion.Type;

/** Two rounds of five themes of five questions, and a final question. */
export const QuestionSet = stored.set;
export type QuestionSet = typeof QuestionSet.Type;

export const QuestionSetInput = makeSetSchemas(ImageInput).set;

export const SetSummary = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  locale: SetLocale,
});
export type SetSummary = typeof SetSummary.Type;

export const summarizeSet = (set: QuestionSet): SetSummary =>
  SetSummary.make({ id: set.id, title: set.title, locale: set.locale });
