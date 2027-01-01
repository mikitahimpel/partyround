import type { ImageRef, Localized, PublicQuizQuestion, UiLocale } from "@partyround/schema";
import {
  Block,
  Footer,
  HeadingAside,
  StageScreen,
  type GridColumn,
  type Choice,
  type Heading,
  type PlayerToken,
  type ResultRow,
  type Scene,
  type Seats,
  type TitleScale,
} from "@partyround/game-sdk/screen";
import { picturesOf, type BoardModel, type QuizModel } from "../client";
import type { RevealModel } from "../reveal-model";
import { QuizView } from "../view";
import { pointsOf } from "../board";
import { quizStandings, watcherModel } from "./standings";

type Answering = typeof QuizView.cases.Answering.Type;
type Revealed = typeof QuizView.cases.Revealed.Type;
type Choosing = typeof QuizView.cases.Choosing.Type;
type RoundOver = typeof QuizView.cases.RoundOver.Type;

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"] as const;
// The open question and the one after it, so the next pictures are loaded before they show.
const PRELOAD_AHEAD = 1;
// The summary lists the first questions; the standings beside it carry the rest of the round.
const SUMMARY_ROWS = 4;

interface QuizCopy {
  readonly round: (round: number) => string;
  readonly question: (current: number, total: number) => string;
  readonly roundComplete: (round: number) => string;
  readonly lockedIn: (lit: number, total: number) => string;
  readonly right: (right: number, players: number) => string;
  readonly typeAnswer: string;
  readonly planningTitle: string;
  readonly planningDetail: string;
  readonly picks: (name: string) => string;
  readonly board: (round: number) => string;
  readonly otherTheme: string;
  readonly answerIs: (answer: string) => string;
  readonly nobodyRight: string;
  readonly teamResult: (name: string, points: number) => string;
  readonly teamMissed: (name: string) => string;
  readonly review: (current: number, total: number) => string;
}

const copy: Localized<QuizCopy> = {
  en: {
    round: (round) => `Round ${round}`,
    question: (current, total) => `Question ${current} of ${total}`,
    roundComplete: (round) => `Round ${round} complete`,
    lockedIn: (lit, total) => `${lit} of ${total} locked in`,
    right: (right, players) => `${right} of ${players} right`,
    typeAnswer: "Type your answer on your phone",
    planningTitle: "The host is choosing questions",
    planningDetail: "Phones at the ready: the first question lands here.",
    picks: (name) => `${name} picks a question`,
    board: (round) => `Round ${round} topic grid`,
    otherTheme: "Questions",
    answerIs: (answer) => `Answer: ${answer}`,
    nobodyRight: "Nobody got this one",
    teamResult: (name, points) => `${name} +${points}`,
    teamMissed: (name) => `${name} 0`,
    review: (current, total) => `Going through the answers · ${current} of ${total}`,
  },
  ru: {
    round: (round) => `Раунд ${round}`,
    question: (current, total) => `Вопрос ${current} из ${total}`,
    roundComplete: (round) => `Раунд ${round} завершён`,
    lockedIn: (lit, total) => `Ответили ${lit} из ${total}`,
    right: (right, players) => `Верно ${right} из ${players}`,
    typeAnswer: "Введи ответ на телефоне",
    planningTitle: "Ведущий выбирает вопросы",
    planningDetail: "Телефоны наготове: первый вопрос появится здесь.",
    picks: (name) => `Выбирает ${name}`,
    board: (round) => `Сетка тем · раунд ${round}`,
    otherTheme: "Вопросы",
    answerIs: (answer) => `Ответ: ${answer}`,
    nobodyRight: "Никто не угадал",
    teamResult: (name, points) => `${name} +${points}`,
    teamMissed: (name) => `${name} 0`,
    review: (current, total) => `Разбор · ${current} из ${total}`,
  },
};

/** The game's name in the header. */
export const quizTitle: Localized = { en: "Quiz", ru: "Викторина" };

/** What the stage is about, after "Quiz ·" in the header. */
export const quizEyebrow = (view: QuizView, locale: UiLocale): string =>
  QuizView.match(view, {
    Planning: ({ round }) => copy[locale].round(round),
    Choosing: ({ round }) => copy[locale].board(round),
    Answering: ({ index, questions, round, board }) =>
      board === undefined
        ? copy[locale].question(index + 1, questions.length)
        : copy[locale].board(round),
    Revealed: ({ index, questions, round, board }) =>
      board === undefined
        ? copy[locale].question(index + 1, questions.length)
        : copy[locale].board(round),
    RoundOver: ({ round }) => copy[locale].roundComplete(round),
  });

/** The letter an answer is read out by: "A" for the first. */
export const optionKey = (position: number): string =>
  OPTION_KEYS[position] ?? String(position + 1);

/** Answers with pictures stand as picture cards; one picture is enough to switch the grid. */
export const hasPictureOptions = (question: PublicQuizQuestion): boolean =>
  question.options.some((option) => option.image !== undefined);

/** A question beside its picture reads a size smaller, so both fit the row. */
export const questionScale = (question: PublicQuizQuestion | undefined): TitleScale =>
  question?.image === undefined ? "headline" : "title";

/** Every picture a screen should have ready: the open question's and the next one's. */
export const quizPicturesAhead = (view: QuizView): ReadonlyArray<ImageRef> =>
  view._tag === "Answering" || view._tag === "Revealed"
    ? view.questions.slice(view.index, view.index + 1 + PRELOAD_AHEAD).flatMap(picturesOf)
    : [];

/** Every player's token, lit once they have answered the open question. */
export const answerTokens = (view: QuizView, seats: Seats): ReadonlyArray<PlayerToken> => {
  const answered = watcherModel(view, seats).answeredPlayerIds;
  return seats.map((seat) => ({ playerId: seat.playerId, lit: answered.includes(seat.playerId) }));
};

export const lockedInLabel = (tokens: ReadonlyArray<PlayerToken>, locale: UiLocale): string =>
  copy[locale].lockedIn(tokens.filter((token) => token.lit).length, tokens.length);

const rightCount = (view: RoundOver, questionId: string) =>
  view.answers.filter((answer) => answer.questionId === questionId && answer.isCorrect).length;

/** "3 of 5 right" for a question once the round is over. */
export const rightLabel = (
  view: RoundOver,
  questionId: string,
  players: number,
  locale: UiLocale,
): string => copy[locale].right(rightCount(view, questionId), players);

/** A topic-grid question's theme and price, "Cinema · 300", read above the question. */
const boardDetail = (
  question: PublicQuizQuestion | undefined,
  model: QuizModel,
  locale: UiLocale,
) => {
  if (question === undefined || model.board === undefined) return undefined;
  const price = String(question.points ?? pointsOf(question));
  return `${question.category ?? copy[locale].otherTheme} · ${price}`;
};

// A topic grid counts the squares of its round played so far; a plain quiz counts its questions.
const counterOf = (view: Answering | Revealed, model: QuizModel) => {
  if (model.board === undefined) return { current: view.index + 1, total: view.questions.length };
  const cells = model.board.columns.flatMap((column) => column.cells);
  return { current: cells.filter((cell) => cell.played).length, total: cells.length };
};

const heading = (
  view: Answering | Revealed,
  question: PublicQuizQuestion | undefined,
  scene: Scene,
) => {
  const model = watcherModel(view, scene.seats);
  const compact = question !== undefined && hasPictureOptions(question);
  const picture =
    question?.image === undefined
      ? []
      : [HeadingAside.Picture({ image: question.image, size: compact ? "medium" : "large" })];
  const timer =
    scene.timerEndsAt === null
      ? []
      : [HeadingAside.Timer({ endsAt: scene.timerEndsAt, size: "large" })];
  return {
    prop: {
      name: "question-card-stack",
      size: compact ? "compact" : "large",
      counter: counterOf(view, model),
    },
    title: question?.question ?? "",
    scale: questionScale(question),
    lines: 3,
    detail: boardDetail(question, model, scene.locale),
    aside: [...picture, ...timer],
  } satisfies Heading;
};

const choicesOf = (question: PublicQuizQuestion): ReadonlyArray<Choice> =>
  question.options.map((option, position) => ({
    id: option.id,
    label: option.label,
    tone: position,
    key: optionKey(position),
    picture: option.image,
    state: "open",
  }));

/** The answers as keyed cards, or one card asking for a typed answer. */
const answersOf = (question: PublicQuizQuestion, locale: UiLocale): Block =>
  question.options.length === 0
    ? Block.Placard({ text: copy[locale].typeAnswer })
    : Block.Choices({ look: "cards", items: choicesOf(question) });

const answeringScreen = (view: Answering, scene: Scene): StageScreen => {
  const question = watcherModel(view, scene.seats).currentQuestion;
  const tokens = answerTokens(view, scene.seats);
  return StageScreen.Play({
    heading: heading(view, question, scene),
    body: question === undefined ? [] : [answersOf(question, scene.locale)],
    footer: Footer.Tokens({ tokens, note: lockedInLabel(tokens, scene.locale) }),
  });
};

// The answer stands where the question was: right options lit, the rest faded, and who scored.
const revealedChoices = (reveal: RevealModel): ReadonlyArray<Choice> =>
  reveal.question.options.map((option, position) => ({
    id: option.id,
    label: option.label,
    tone: position,
    key: optionKey(position),
    picture: option.image,
    state: reveal.correctOptionIds.includes(option.id) ? "chosen" : "faded",
  }));

const revealedAnswer = (reveal: RevealModel, locale: UiLocale): Block =>
  reveal.question.options.length === 0
    ? Block.Placard({ text: copy[locale].answerIs(reveal.correctLabels.join(" / ")) })
    : Block.Choices({ look: "cards", items: revealedChoices(reveal) });

const teamLine = (reveal: RevealModel, locale: UiLocale) =>
  reveal.outcomes
    .filter((outcome) => outcome.isTeam)
    .map((outcome) =>
      outcome.isCorrect
        ? copy[locale].teamResult(outcome.name, outcome.points)
        : copy[locale].teamMissed(outcome.name),
    )
    .join(" · ");

const scorers = (view: Revealed, reveal: RevealModel) =>
  view.answers
    .filter((answer) => answer.questionId === reveal.question.id && answer.isCorrect === true)
    .map((answer) => ({ playerId: answer.userId, points: answer.points ?? 0 }));

const revealedScreen = (view: Revealed, scene: Scene): StageScreen => {
  const model = watcherModel(view, scene.seats);
  const reveal = model.reveal;
  const teams = reveal === undefined ? "" : teamLine(reveal, scene.locale);
  const body =
    reveal === undefined
      ? []
      : [
          revealedAnswer(reveal, scene.locale),
          ...(teams === "" ? [] : [Block.Placard({ text: teams })]),
        ];
  return StageScreen.Play({
    heading: {
      ...heading(view, model.currentQuestion, { ...scene, timerEndsAt: null }),
      detail: reveal?.explanation,
    },
    body,
    footer: Footer.Awards({
      awards: reveal === undefined ? [] : scorers(view, reveal),
      empty: copy[scene.locale].nobodyRight,
    }),
  });
};

const cellState = (played: boolean, picked: boolean) => {
  if (picked) return "picked";
  return played ? "played" : "open";
};

/** The topic grid as the big screen draws it: a column per theme, a square per price. */
export const boardColumnsOf = (
  board: BoardModel,
  openId: string | undefined,
  locale: UiLocale,
): ReadonlyArray<GridColumn> =>
  board.columns.map((column) => ({
    title: column.category ?? copy[locale].otherTheme,
    cells: column.cells.map((cell) => ({
      label: String(cell.points),
      state: cellState(cell.played, cell.questionId === openId),
    })),
  }));

const choosingScreen = (view: Choosing, scene: Scene): StageScreen => {
  const model = watcherModel(view, scene.seats);
  const board = model.board;
  return StageScreen.Play({
    heading: {
      title: copy[scene.locale].picks(board?.chooserName ?? ""),
      scale: "title",
      aside: [],
    },
    body:
      board === undefined
        ? []
        : [Block.Grid({ columns: boardColumnsOf(board, undefined, scene.locale) })],
    footer: undefined,
  });
};

// A topic-grid round sums up its own squares in the order they were picked; a plain quiz its list.
const roundQuestions = (view: RoundOver): ReadonlyArray<PublicQuizQuestion> => {
  if (view.board === undefined) return view.questions;
  const played = view.board.played.flatMap((id) =>
    view.questions.filter((question) => question.id === id),
  );
  const last = played.at(-1);
  return last === undefined ? [] : played.filter((question) => question.round === last.round);
};

const resultRows = (view: RoundOver, scene: Scene): ReadonlyArray<ResultRow> =>
  roundQuestions(view)
    .slice(0, SUMMARY_ROWS)
    .map((question, index) => ({
      number: index + 1,
      text: question.question,
      note: rightLabel(view, question.id, scene.seats.length, scene.locale),
    }));

const reviewOf = (view: QuizView) => view.review ?? [];

/** How many questions the game showed, for the host to go back through once it is over. */
export const quizReviewCount = (view: QuizView): number => reviewOf(view).length;

export const quizReviewEyebrow = (view: QuizView, index: number, locale: UiLocale): string =>
  copy[locale].review(index + 1, quizReviewCount(view));

// The model lists the latest first; the big screen goes through the game from its start.
const entryAt = (view: QuizView, scene: Scene, index: number) => {
  const history = watcherModel(view, scene.seats).history;
  return history[history.length - 1 - index];
};

/** A played question as it was revealed: its answer, its explanation and who got it. */
export const quizReviewScreen = (view: QuizView, index: number, scene: Scene): StageScreen => {
  const entry = entryAt(view, scene, index);
  // An index past the review (a game that kept fewer questions) shows the game as it ended.
  if (entry === undefined) return quizScreen(view, scene);
  const { reveal } = entry;
  const question = reveal.question;
  const teams = teamLine(reveal, scene.locale);
  const picture =
    question.image === undefined
      ? []
      : [HeadingAside.Picture({ image: question.image, size: "medium" })];
  const scorers = (reviewOf(view)[index]?.answers ?? [])
    .filter((answer) => answer.isCorrect === true)
    .map((answer) => ({ playerId: answer.userId, points: answer.points ?? 0 }));
  return StageScreen.Play({
    heading: {
      prop: {
        name: "question-card-stack",
        size: hasPictureOptions(question) ? "compact" : "large",
        counter: { current: index + 1, total: quizReviewCount(view) },
      },
      title: question.question,
      scale: questionScale(question),
      lines: 3,
      detail: reveal.explanation,
      aside: picture,
    },
    body: [
      revealedAnswer(reveal, scene.locale),
      ...(teams === "" ? [] : [Block.Placard({ text: teams })]),
    ],
    footer: Footer.Awards({ awards: scorers, empty: copy[scene.locale].nobodyRight }),
  });
};

/** A question, its answers and who has locked in; the round's results once it is over. */
export const quizScreen = (view: QuizView, scene: Scene): StageScreen =>
  QuizView.match(view, {
    Planning: () =>
      StageScreen.Moment({
        prop: "question-card-stack",
        title: copy[scene.locale].planningTitle,
        detail: copy[scene.locale].planningDetail,
      }),
    Choosing: (choosing) => choosingScreen(choosing, scene),
    Answering: (answering) => answeringScreen(answering, scene),
    Revealed: (revealed) => revealedScreen(revealed, scene),
    RoundOver: (over) =>
      StageScreen.Results({
        // The round is scored: Quiz's question card with its seal, not the card in play.
        prop: "scored-card",
        title: copy[scene.locale].roundComplete(over.round),
        rows: resultRows(over, scene),
        standings: quizStandings(over, scene.seats),
      }),
  });
