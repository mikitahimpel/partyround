import { defineClient, findSeat, type ClientContext, type Seat } from "@partyround/game-core";
import type { ImageRef, PublicQuizAnswer, PublicQuizQuestion, QuizTeam } from "@partyround/schema";
import { Quiz } from "./definition";
import type { QuizView } from "./view";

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

export interface QuizModel {
  readonly phase: QuizView["_tag"];
  readonly round: number;
  readonly teams: ReadonlyArray<QuizTeam>;
  readonly questions: ReadonlyArray<PublicQuizQuestion>;
  readonly questionIndex: number;
  readonly currentQuestion: PublicQuizQuestion | undefined;
  readonly answers: ReadonlyArray<PublicQuizAnswer>;
  readonly answeredPlayerIds: ReadonlyArray<string>;
  readonly myAnswer: PublicQuizAnswer | undefined;
  readonly scores: ReadonlyArray<PlayerScore>;
  readonly teamStandings: ReadonlyArray<TeamStanding>;
}

const byPosition = (left: PublicQuizQuestion, right: PublicQuizQuestion) =>
  (left.position ?? 0) - (right.position ?? 0);

const nameOf = (seats: ReadonlyArray<Seat>, playerId: string) =>
  findSeat(seats, playerId)?.name ?? playerId;

const scoreOf = (
  answers: ReadonlyArray<PublicQuizAnswer>,
  seats: ReadonlyArray<Seat>,
  totalCount: number,
  playerId: string,
): PlayerScore => {
  const own = answers.filter((answer) => answer.userId === playerId);
  return {
    playerId,
    name: nameOf(seats, playerId),
    score: own.reduce((sum, answer) => sum + (answer.points ?? 0), 0),
    correctCount: own.filter((answer) => answer.isCorrect).length,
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

export const projectQuizClient = (view: QuizView, context: ClientContext): QuizModel => {
  const questions = view._tag === "Planning" ? [] : [...view.questions].sort(byPosition);
  const answers = view._tag === "Planning" ? [] : view.answers;
  const questionIndex = view._tag === "Answering" ? view.index : 0;
  const currentQuestion = view._tag === "Answering" ? questions[questionIndex] : undefined;
  const currentAnswers = answers.filter((answer) => answer.questionId === currentQuestion?.id);
  const seated = context.seats.map((seat) => seat.playerId);
  const scores = seated.map((id) => scoreOf(answers, context.seats, questions.length, id));
  return {
    phase: view._tag,
    round: view.round,
    teams: view.teams,
    questions,
    questionIndex,
    currentQuestion,
    answers,
    answeredPlayerIds: currentAnswers.map((answer) => answer.userId),
    myAnswer: currentAnswers.find((answer) => answer.userId === context.viewer),
    scores,
    teamStandings: view.teams.map((team) => standingOf(team, scores)),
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
