import { Schema } from "effect";
import { ImageInput, ImageRef } from "@partyround/schema";
import {
  MAX_QUESTIONS_PER_THEME,
  MAX_ROUNDS,
  MAX_SPECIALS_PER_ROUND,
  MAX_THEMES_PER_ROUND,
  MIN_QUESTIONS_PER_THEME,
  MIN_ROUNDS,
  MIN_THEMES_PER_ROUND,
  type BoardSize,
} from "../rules";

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

// Other spellings a game without a host accepts as the answer ("Da Vinci", "Леонардо").
export const MAX_ALIASES = 8;
export const Aliases = Schema.Array(AnswerText).check(Schema.isMaxLength(MAX_ALIASES));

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

type SetShape = { readonly rounds: ReadonlyArray<RoundShape> };

/** The count most of the list shares; the earliest one on a tie. */
const usualCount = (counts: ReadonlyArray<number>): number => {
  const timesOf = (count: number) => counts.filter((other) => other === count).length;
  return counts.reduce((usual, count) => (timesOf(count) > timesOf(usual) ? count : usual), 0);
};

// The board keeps one grid for the whole game, so every round has as many themes and every theme
// as many questions as most of the others; each one that differs is named where it is.
const shapeIssues = (set: SetShape): ReadonlyArray<Schema.FilterIssue> => {
  const themes = usualCount(set.rounds.map((round) => round.themes.length));
  const questions = usualCount(
    set.rounds.flatMap((round) => round.themes.map((theme) => theme.questions.length)),
  );
  return set.rounds.flatMap((round, roundIndex) => {
    const roundIssue: ReadonlyArray<Schema.FilterIssue> =
      round.themes.length === themes
        ? []
        : [
            {
              path: ["rounds", roundIndex, "themes"],
              issue: `Every round needs ${themes} themes, as most do`,
            },
          ];
    const themeIssues = round.themes.flatMap((theme, themeIndex) =>
      theme.questions.length === questions
        ? []
        : [
            {
              path: ["rounds", roundIndex, "themes", themeIndex, "questions"],
              issue: `Every theme needs ${questions} questions, as most do`,
            },
          ],
    );
    return [...roundIssue, ...themeIssues];
  });
};

// Stored sets hold `ImageRef`s; authored ones may still ask for a `{ generate }` picture.
const makeSetSchemas = <Image extends Schema.Top>(image: Image) => {
  const question = Schema.Struct({
    question: QuestionText,
    answer: AnswerText,
    aliases: Schema.optional(Aliases),
    image: Schema.optional(image),
    special: Schema.optional(Special),
  });
  const theme = Schema.Struct({
    title: ThemeTitle,
    questions: Schema.Array(question).check(
      Schema.isBetweenLength(MIN_QUESTIONS_PER_THEME, MAX_QUESTIONS_PER_THEME),
    ),
  });
  const round = Schema.Struct({
    themes: Schema.Array(theme).check(
      Schema.isBetweenLength(MIN_THEMES_PER_ROUND, MAX_THEMES_PER_ROUND),
    ),
  }).check(Schema.makeFilter(roundIssues));
  const final = Schema.Struct({
    theme: ThemeTitle,
    question: QuestionText,
    answer: AnswerText,
    aliases: Schema.optional(Aliases),
    image: Schema.optional(image),
  });
  const set = Schema.Struct({
    id: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(SET_ID_MAX_LENGTH)),
    title: text(SET_TITLE_MAX_LENGTH),
    locale: SetLocale,
    rounds: Schema.Array(round).check(Schema.isBetweenLength(MIN_ROUNDS, MAX_ROUNDS)),
    // A pack may end on its last board instead of a final question.
    final: Schema.optional(final),
  }).check(Schema.makeFilter(shapeIssues));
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

/** One to three rounds of one grid of themes and questions, and maybe a final question. */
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

/** A set's shape, read from its first round: the schema keeps every round alike. */
export const sizeOfSet = (set: SetShape & { readonly final?: unknown }): BoardSize => {
  const themes = set.rounds[0]?.themes ?? [];
  return {
    rounds: set.rounds.length,
    themes: themes.length,
    questions: themes[0]?.questions.length ?? 0,
    final: set.final !== undefined,
  };
};
