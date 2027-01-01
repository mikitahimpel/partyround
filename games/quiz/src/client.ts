import { defineClient, findSeat, type ClientContext, type Seat } from "@partyround/game-sdk";
import type { ImageRef, PublicQuizAnswer, PublicQuizQuestion, QuizTeam } from "@partyround/schema";
import { boardColumns, currentStage, pointsOf, sideOf, stageOf, stageQuestions } from "./board";
import { Quiz } from "./definition";
import type { Earlier } from "./schema";
import { revealModelOf, type RevealModel } from "./reveal-model";
import {
  reviewEntriesOf,
  roundResultsOf,
  type ReviewEntry,
  type RoundResult,
} from "./review-model";
import type { BoardView, QuizView } from "./view";

export interface PlayerScore {
  readonly playerId: string;
  readonly name: string;
  readonly score: number;
  readonly correctCount: number;
  readonly totalCount: number;
}

export interface TeamStanding {
  readonly teamId: string;
  readonly teamName: string;
  readonly score: number;
  readonly members: ReadonlyArray<{ readonly name: string; readonly score: number }>;
}

export interface BoardCell {
  readonly questionId: string;
  readonly points: number;
  readonly played: boolean;
}

export interface BoardColumn {
  /** The theme over the column; undefined for questions that name none. */
  readonly category: string | undefined;
  readonly cells: ReadonlyArray<BoardCell>;
}

export interface BoardModel {
  /** The pack round the board shows. */
  readonly stage: number;
  readonly columns: ReadonlyArray<BoardColumn>;
  /** The team or player whose turn it is to pick. */
  readonly chooserName: string;
  /** Whether the viewer's own side is picking. */
  readonly isMyTurn: boolean;
  /** Whether the viewer may pick now: on their side's turn, or as the host at any time. */
  readonly canPick: boolean;
}

export interface QuizModel {
  readonly phase: QuizView["_tag"];
  readonly round: number;
  readonly teams: ReadonlyArray<QuizTeam>;
  readonly questions: ReadonlyArray<PublicQuizQuestion>;
  readonly questionIndex: number;
  readonly currentQuestion: PublicQuizQuestion | undefined;
  readonly answers: ReadonlyArray<PublicQuizAnswer>;
  /** Players whose answer to the open question is in, their own or their team's. */
  readonly answeredPlayerIds: ReadonlyArray<string>;
  readonly myAnswer: PublicQuizAnswer | undefined;
  readonly scores: ReadonlyArray<PlayerScore>;
  readonly teamStandings: ReadonlyArray<TeamStanding>;
  /** The teammate who already answered the open question for the viewer's team. */
  readonly answeredForMe: string | undefined;
  /** The board while a board round picks and plays; undefined in a plain quiz. */
  readonly board: BoardModel | undefined;
  /** The answer to the question just closed, while it is shown; undefined otherwise. */
  readonly reveal: RevealModel | undefined;
  /** Until when the shown answer or the round's results stay up before the host's plain Next. */
  readonly heldUntil: number | undefined;
  /** Every question already shown in this game, the latest first. */
  readonly history: ReadonlyArray<ReviewEntry>;
  /** The results of every round already over, the latest first. */
  readonly roundResults: ReadonlyArray<RoundResult>;
}

const byPosition = (left: PublicQuizQuestion, right: PublicQuizQuestion) =>
  (left.position ?? 0) - (right.position ?? 0);

const nameOf = (seats: ReadonlyArray<Seat>, playerId: string) =>
  findSeat(seats, playerId)?.name ?? playerId;

// A player's standing over the whole game: the rounds already played plus this one.
const scoreOf = (
  answers: ReadonlyArray<PublicQuizAnswer>,
  seats: ReadonlyArray<Seat>,
  totalCount: number,
  earlier: Earlier | undefined,
  playerId: string,
): PlayerScore => {
  const own = answers.filter((answer) => answer.userId === playerId);
  const kept = earlier?.scores.find((score) => score.playerId === playerId);
  const points = own.reduce((sum, answer) => sum + (answer.points ?? 0), 0);
  const correct = own.filter((answer) => answer.isCorrect).length;
  return {
    playerId,
    name: nameOf(seats, playerId),
    score: (kept?.points ?? 0) + points,
    correctCount: (kept?.correct ?? 0) + correct,
    totalCount,
  };
};

const standingOf = (team: QuizTeam, scores: ReadonlyArray<PlayerScore>): TeamStanding => {
  const members = team.playerIds.map((playerId) => {
    const score = scores.find((entry) => entry.playerId === playerId);
    return { name: score?.name ?? playerId, score: score?.score ?? 0 };
  });
  const score = members.reduce((sum, member) => sum + member.score, 0);
  return { teamId: team.id, teamName: team.name, score, members };
};

const chooserNameOf = (teams: ReadonlyArray<QuizTeam>, seats: ReadonlyArray<Seat>, id: string) =>
  teams.find((team) => team.id === id)?.name ?? nameOf(seats, id);

const columnsOf = (questions: ReadonlyArray<PublicQuizQuestion>, board: BoardView) =>
  boardColumns(questions).map((column) => ({
    category: column.category,
    cells: column.questions.map((question) => ({
      questionId: question.id,
      points: pointsOf(question),
      played: board.played.includes(question.id),
    })),
  }));

// While a question is open the board shows its pack round; between picks, the next one left.
const stageShown = (
  questions: ReadonlyArray<PublicQuizQuestion>,
  board: BoardView,
  open: PublicQuizQuestion | undefined,
) => {
  if (open !== undefined) return stageOf(open);
  const last = questions.at(-1);
  return currentStage(questions, board.played) ?? (last === undefined ? 1 : stageOf(last));
};

// A team answers once, so a teammate's answer counts for every player of the team.
const answeredPlayers = (
  teams: ReadonlyArray<QuizTeam>,
  answers: ReadonlyArray<PublicQuizAnswer>,
  seated: ReadonlyArray<string>,
) => {
  const sides = new Set(answers.map((answer) => sideOf(teams, answer.userId)));
  const answerers = answers.map((answer) => answer.userId);
  const covered = seated.filter((playerId) => sides.has(sideOf(teams, playerId)));
  return [...new Set([...answerers, ...covered])];
};

// A team answers once, so a teammate's answer is the viewer's too.
const teammateAnswer = (
  teams: ReadonlyArray<QuizTeam>,
  answers: ReadonlyArray<PublicQuizAnswer>,
  context: ClientContext,
) => {
  if (teams.length === 0) return undefined;
  const side = sideOf(teams, context.viewer);
  const answer = answers.find(
    (candidate) => candidate.userId !== context.viewer && sideOf(teams, candidate.userId) === side,
  );
  return answer === undefined ? undefined : nameOf(context.seats, answer.userId);
};

const boardOf = (
  view: QuizView,
  questions: ReadonlyArray<PublicQuizQuestion>,
  open: PublicQuizQuestion | undefined,
  context: ClientContext,
): BoardModel | undefined => {
  if (view._tag === "Planning" || view._tag === "RoundOver") return undefined;
  if (view.board === undefined) return undefined;
  const board = view.board;
  const stage = stageShown(questions, board, open);
  const isMyTurn = sideOf(view.teams, context.viewer) === board.chooser;
  const isHost = findSeat(context.seats, context.viewer)?.role === "host";
  return {
    stage,
    columns: columnsOf(stageQuestions(questions, stage), board),
    chooserName: chooserNameOf(view.teams, context.seats, board.chooser),
    isMyTurn,
    canPick: view._tag === "Choosing" && (isMyTurn || isHost),
  };
};

// A round is over once its results are up, and stays over while the next one plans and plays.
const lastRoundOver = (view: QuizView) => (view._tag === "RoundOver" ? view.round : view.round - 1);

export const projectQuizClient = (view: QuizView, context: ClientContext): QuizModel => {
  const questions = view._tag === "Planning" ? [] : [...view.questions].sort(byPosition);
  const answers = view._tag === "Planning" ? [] : view.answers;
  const hasQuestion = view._tag === "Answering" || view._tag === "Revealed";
  const questionIndex = hasQuestion ? view.index : 0;
  const currentQuestion = hasQuestion ? questions[questionIndex] : undefined;
  const currentAnswers = answers.filter((answer) => answer.questionId === currentQuestion?.id);
  const seated = context.seats.map((seat) => seat.playerId);
  const totalCount = (view.earlier?.questions ?? 0) + questions.length;
  const score = (id: string) => scoreOf(answers, context.seats, totalCount, view.earlier, id);
  const scores = seated.map(score);
  const review = view.review ?? [];
  return {
    phase: view._tag,
    round: view.round,
    teams: view.teams,
    questions,
    questionIndex,
    currentQuestion,
    answers,
    answeredPlayerIds: answeredPlayers(view.teams, currentAnswers, seated),
    myAnswer: currentAnswers.find((answer) => answer.userId === context.viewer),
    scores,
    teamStandings: view.teams.map((team) => standingOf(team, scores)),
    answeredForMe: teammateAnswer(view.teams, currentAnswers, context),
    board: boardOf(view, questions, currentQuestion, context),
    reveal:
      view._tag === "Revealed" && currentQuestion !== undefined
        ? revealModelOf(view.reveal, currentQuestion, view.teams, answers, context)
        : undefined,
    heldUntil: view._tag === "Revealed" || view._tag === "RoundOver" ? view.heldUntil : undefined,
    history: reviewEntriesOf(review, view.teams, context),
    roundResults: roundResultsOf(review, view.teams, context, lastRoundOver(view)),
  };
};

export const QuizClient = defineClient(Quiz, projectQuizClient);

/** Every picture a question shows: its own, then its options' in order. */
export const picturesOf = (question: PublicQuizQuestion | undefined): ReadonlyArray<ImageRef> => {
  if (question === undefined) return [];
  const options = question.options.flatMap((option) => (option.image ? [option.image] : []));
  return question.image ? [question.image, ...options] : options;
};

// The current question and the one after it, so a screen can load the next pictures early.
const PRELOAD_AHEAD = 1;

export const upcomingPictures = (model: QuizModel): ReadonlyArray<ImageRef> =>
  model.questions
    .slice(model.questionIndex, model.questionIndex + 1 + PRELOAD_AHEAD)
    .flatMap(picturesOf);
