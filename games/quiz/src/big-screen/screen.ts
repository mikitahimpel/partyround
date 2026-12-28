import type { ImageRef, PublicQuizQuestion } from "@partyround/schema";
import {
  Block,
  Footer,
  HeadingAside,
  StageScreen,
  type Choice,
  type Heading,
  type PlayerToken,
  type ResultRow,
  type Scene,
  type Seats,
  type TitleScale,
} from "@partyround/game-sdk/screen";
import { picturesOf } from "../client";
import { QuizView } from "../view";
import { quizStandings, watcherModel } from "./standings";

type Answering = typeof QuizView.cases.Answering.Type;
type RoundOver = typeof QuizView.cases.RoundOver.Type;

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"] as const;
// The open question and the one after it, so the next pictures are loaded before they show.
const PRELOAD_AHEAD = 1;
// The summary lists the first questions; the standings beside it carry the rest of the round.
const SUMMARY_ROWS = 4;

/** What the stage is about, after "Quiz ·" in the header. */
export const quizEyebrow = (view: QuizView): string =>
  QuizView.match(view, {
    Planning: ({ round }) => `Round ${round}`,
    Answering: ({ index, questions }) => `Question ${index + 1} of ${questions.length}`,
    RoundOver: ({ round }) => `Round ${round} complete`,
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
  view._tag === "Answering"
    ? view.questions.slice(view.index, view.index + 1 + PRELOAD_AHEAD).flatMap(picturesOf)
    : [];

/** Every player's token, lit once they have answered the open question. */
export const answerTokens = (view: QuizView, seats: Seats): ReadonlyArray<PlayerToken> => {
  const answered = watcherModel(view, seats).answeredPlayerIds;
  return seats.map((seat) => ({ playerId: seat.playerId, lit: answered.includes(seat.playerId) }));
};

export const lockedInLabel = (tokens: ReadonlyArray<PlayerToken>): string =>
  `${tokens.filter((token) => token.lit).length} of ${tokens.length} locked in`;

const rightCount = (view: RoundOver, questionId: string) =>
  view.answers.filter((answer) => answer.questionId === questionId && answer.isCorrect).length;

/** "3 of 5 right" for a question once the round is over. */
export const rightLabel = (view: RoundOver, questionId: string, players: number): string =>
  `${rightCount(view, questionId)} of ${players} right`;

const heading = (view: Answering, question: PublicQuizQuestion | undefined, scene: Scene) => {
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
      counter: { current: view.index + 1, total: view.questions.length },
    },
    title: question?.question ?? "",
    scale: questionScale(question),
    lines: 3,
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
const answersOf = (question: PublicQuizQuestion): Block =>
  question.options.length === 0
    ? Block.Placard({ text: "Type your answer on your phone" })
    : Block.Choices({ look: "cards", items: choicesOf(question) });

const answeringScreen = (view: Answering, scene: Scene): StageScreen => {
  const question = watcherModel(view, scene.seats).currentQuestion;
  const tokens = answerTokens(view, scene.seats);
  return StageScreen.Play({
    heading: heading(view, question, scene),
    body: question === undefined ? [] : [answersOf(question)],
    footer: Footer.Tokens({ tokens, note: lockedInLabel(tokens) }),
  });
};

const resultRows = (view: RoundOver, seats: Seats): ReadonlyArray<ResultRow> =>
  view.questions.slice(0, SUMMARY_ROWS).map((question, index) => ({
    number: index + 1,
    text: question.question,
    note: rightLabel(view, question.id, seats.length),
  }));

/** A question, its answers and who has locked in; the round's results once it is over. */
export const quizScreen = (view: QuizView, scene: Scene): StageScreen =>
  QuizView.match(view, {
    Planning: () =>
      StageScreen.Moment({
        prop: "question-card-stack",
        title: "The host is choosing questions",
        detail: "Phones at the ready: the first question lands here.",
      }),
    Answering: (answering) => answeringScreen(answering, scene),
    RoundOver: (over) =>
      StageScreen.Results({
        prop: "question-card-stack",
        title: `Round ${over.round} complete`,
        rows: resultRows(over, scene.seats),
        standings: quizStandings(over, scene.seats),
      }),
  });
