import type { QuizQuestion } from "@partyround/schema";

/**
 * A generated question as a pack stores it: the room's question without its place in the run,
 * and without the fields the model left out, since a pack's optional fields take no `undefined`.
 */
export const packQuestionOf = (question: QuizQuestion) => ({
  id: question.id,
  question: question.question,
  controlType: question.controlType,
  options: question.options.map((option) => ({
    id: option.id,
    label: option.label,
    ...(option.image ? { image: option.image } : {}),
  })),
  correctAnswers: question.correctAnswers,
  difficulty: question.difficulty,
  ...(question.image ? { image: question.image } : {}),
  ...(question.category ? { category: question.category } : {}),
  ...(question.round === undefined ? {} : { round: question.round }),
  ...(question.explanation ? { explanation: question.explanation } : {}),
  ...(question.timeLimit === undefined ? {} : { timeLimit: question.timeLimit }),
  ...(question.points === undefined ? {} : { points: question.points }),
});

// The generators take a theme of at most 200 characters.
const TOPIC_MAX = 200;
// A topic-grid question's category holds 40 characters.
const CATEGORY_MAX = 40;
// A topic grid's prices: 100, 200, 300… down each theme's column.
const PRICE_STEP = 100;

/**
 * The themes the host chose, as one request for a generator. With `total` set the pack takes
 * that many themes, and the generator picks the ones left open.
 */
export const themesTopic = (themes: ReadonlyArray<string>, total?: number): string => {
  const open = total === undefined ? 0 : Math.max(0, total - themes.length);
  const listed = themes.join("; ");
  const rest = open > 0 ? ` + ${open} more themes of your choice` : "";
  const text = themes.length === 0 ? `${open} themes of your choice` : `${listed}${rest}`;
  return text.slice(0, TOPIC_MAX);
};

type BoardTheme = {
  readonly title: string;
  readonly questions: ReadonlyArray<{ readonly question: string; readonly answer: string }>;
};

/**
 * A generated board as a quiz topic grid: every theme a column, every question typed in and
 * worth its row's price, so the room plays it as «Сетка тем».
 */
export const gridQuestionsOf = (
  themes: ReadonlyArray<BoardTheme>,
  difficulty: "easy" | "medium" | "hard",
) =>
  themes.flatMap((theme, column) =>
    theme.questions.map((item, row) => ({
      id: `grid-${column + 1}-${row + 1}`,
      question: item.question,
      controlType: "text-input" as const,
      options: [],
      correctAnswers: [item.answer],
      difficulty,
      category: theme.title.slice(0, CATEGORY_MAX),
      points: (row + 1) * PRICE_STEP,
    })),
  );

/**
 * A topic grid in the shape the host asked for: the first `themes` themes that carry at least
 * `prices` questions, each cut to `prices`. A theme with fewer questions can't fill its column,
 * so it is left out and counted in `missing`, for the generator to be asked again.
 */
export const fitGrid = <Theme extends BoardTheme>(
  drawn: ReadonlyArray<Theme>,
  themes: number,
  prices: number,
): { readonly themes: ReadonlyArray<Theme>; readonly missing: number } => {
  const full = drawn
    .filter((theme) => theme.questions.length >= prices)
    .slice(0, themes)
    .map((theme) => ({ ...theme, questions: theme.questions.slice(0, prices) }));
  return { themes: full, missing: themes - full.length };
};
