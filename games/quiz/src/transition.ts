import { Match } from "effect";
import {
  actingPlayerId,
  isHost,
  reject,
  step,
  type Actor,
  type GameContext,
  type Intent,
  type Transition,
} from "@partyround/game-sdk";
import type { QuizQuestion, QuizTeam } from "@partyround/schema";
import {
  boardPoints,
  currentStage,
  nextSide,
  pointsOf,
  sideOf,
  sidesOf,
  stageHasCells,
  stageOf,
} from "./board";
import { scoreAnswer, teamScores } from "./scoring";
import type { Board, QuizAction, QuizEvent, QuizState, SubmitAnswer } from "./schema";

type QuizTransition = Transition<QuizState, QuizEvent, QuizAction>;
type Answering = Extract<QuizState, { _tag: "Answering" }>;
type Choosing = Extract<QuizState, { _tag: "Choosing" }>;
type RoundOver = Extract<QuizState, { _tag: "RoundOver" }>;

export const MIN_PLAYERS = 2;

export const planRound = (round: number, teams: ReadonlyArray<QuizTeam>): QuizState => ({
  _tag: "Planning",
  round,
  teams,
});

const hostOnly = (actor: Actor, run: () => QuizTransition): QuizTransition =>
  isHost(actor) ? run() : reject("NotHost", "Only the host can do this");

const createTeams = (state: QuizState, teams: ReadonlyArray<QuizTeam>): QuizTransition => {
  if (state._tag !== "Planning") return reject("WrongPhase", "Teams are set while planning");
  return step({ ...state, teams }, [{ _tag: "TeamsCreated", teamCount: teams.length }]);
};

const placeQuestions = (questions: ReadonlyArray<QuizQuestion>, round: number) =>
  questions.map((question, position) => ({ ...question, round, position }));

// A board keeps each question's pack round: the board shows one pack round at a time.
const placeOnBoard = (questions: ReadonlyArray<QuizQuestion>) =>
  questions.map((question, position) => ({ ...question, round: stageOf(question), position }));

const startBoard = (
  state: Extract<QuizState, { _tag: "Planning" }>,
  questions: ReadonlyArray<QuizQuestion>,
  context: GameContext,
): QuizState => {
  const sides = sidesOf(state.teams, context.players);
  return {
    _tag: "Choosing",
    round: state.round,
    teams: state.teams,
    questions: placeOnBoard(questions),
    answers: [],
    board: { chooser: sides[0] ?? "", played: [] },
  };
};

const configure = (
  state: QuizState,
  questions: ReadonlyArray<QuizQuestion>,
  board: boolean,
  context: GameContext,
): QuizTransition => {
  if (state._tag !== "Planning") return reject("WrongPhase", "The quiz is already running");
  const started: QuizEvent = { _tag: "QuizStarted", questionCount: questions.length };
  if (board) return step(startBoard(state, questions, context), [started]);
  const answering: QuizState = {
    _tag: "Answering",
    round: state.round,
    teams: state.teams,
    questions: placeQuestions(questions, state.round),
    answers: [],
    index: 0,
  };
  return step(answering, [started]);
};

/** The one place a question opens to the table. */
const openQuestion = (state: Answering, events: ReadonlyArray<QuizEvent>): QuizTransition =>
  step(state, events);

const canPickFor = (state: Choosing, actor: Actor, playerId: string) =>
  isHost(actor) || sideOf(state.teams, playerId) === state.board.chooser;

const pickCell = (
  state: QuizState,
  actor: Actor,
  playerId: string,
  questionId: string,
): QuizTransition => {
  if (state._tag !== "Choosing") return reject("WrongPhase", "Nobody is picking a question");
  const index = state.questions.findIndex((question) => question.id === questionId);
  const question = state.questions[index];
  if (question === undefined) return reject("NotFound", "Question not found");
  if (state.board.played.includes(questionId)) {
    return reject("AlreadyDone", "That question has been played");
  }
  if (stageOf(question) !== currentStage(state.questions, state.board.played)) {
    return reject("Invalid", "That question is not on the board yet");
  }
  if (!canPickFor(state, actor, playerId)) return reject("NotYourTurn", "It is not your pick");
  const { board, ...rest } = state;
  const opened: Answering = {
    ...rest,
    _tag: "Answering",
    index,
    board: { ...board, played: [...board.played, questionId] },
  };
  return openQuestion(opened, [{ _tag: "CellPicked", questionId, chooser: board.chooser }]);
};

const endRound = (
  state: Answering,
  board: Board | undefined,
  events: ReadonlyArray<QuizEvent>,
): QuizTransition => {
  const { index: _finished, board: _board, ...rest } = state;
  const over: RoundOver = { ...rest, _tag: "RoundOver", ...(board ? { board } : {}) };
  return step(over, [
    ...events,
    { _tag: "RoundEnded", round: state.round, teamScores: teamScores(state.teams, state.answers) },
  ]);
};

const advance = (state: Answering, events: ReadonlyArray<QuizEvent>): QuizTransition => {
  const index = state.index + 1;
  if (index < state.questions.length) {
    return step({ ...state, index }, [...events, { _tag: "QuestionAdvanced", index }]);
  }
  return endRound(state, undefined, events);
};

// The cell goes dark and the pick passes on; an empty board ends the round.
const closeCell = (
  state: Answering,
  board: Board,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition => {
  const sides = sidesOf(state.teams, context.players);
  const passed: Board = { ...board, chooser: nextSide(sides, board.chooser) };
  const closed = state.questions[state.index];
  if (closed === undefined || !stageHasCells(state.questions, board.played, stageOf(closed))) {
    return endRound(state, passed, events);
  }
  const { index: _closed, board: _board, ...rest } = state;
  return step({ ...rest, _tag: "Choosing", board: passed }, events);
};

/** Once a question is done: a board goes back to picking, a plain quiz to the next question. */
export const afterQuestion = (
  state: Answering,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition =>
  state.board === undefined
    ? advance(state, events)
    : closeCell(state, state.board, events, context);

// A team gives one answer per question: its first member to answer answers for all of it, so a
// team of four scores no more than a team of three. Without teams everyone answers alone.
const answererOf = (state: Answering, playerId: string) => sideOf(state.teams, playerId);

const answerersOf = (state: Answering, questionId: string) =>
  new Set(
    state.answers
      .filter((answer) => answer.questionId === questionId)
      .map((answer) => answererOf(state, answer.userId)),
  );

const everyoneAnswered = (state: Answering, questionId: string, players: ReadonlyArray<string>) => {
  const expected = new Set(players.map((playerId) => answererOf(state, playerId)));
  return answerersOf(state, questionId).size >= expected.size;
};

const valueFor = (state: Answering, question: QuizQuestion, playerId: string) => {
  if (state.board === undefined) return pointsOf(question);
  const onTurn = sideOf(state.teams, playerId) === state.board.chooser;
  return boardPoints(pointsOf(question), onTurn);
};

const submitAnswer = (
  state: QuizState,
  playerId: string,
  submission: SubmitAnswer,
  context: GameContext,
): QuizTransition => {
  if (state._tag !== "Answering") return reject("WrongPhase", "No question is open");
  const question = state.questions.find((candidate) => candidate.id === submission.questionId);
  if (!question) return reject("NotFound", "Question not found");
  if (state.questions[state.index]?.id !== question.id) {
    return reject("Invalid", "Question is not currently active");
  }
  if (answerersOf(state, question.id).has(answererOf(state, playerId))) {
    return reject("AlreadyDone", "Answer already submitted");
  }
  const value = valueFor(state, question, playerId);
  const answer = scoreAnswer(question, submission, playerId, context.now, value);
  const answered = { ...state, answers: [...state.answers, answer] };
  const submitted: QuizEvent = { _tag: "AnswerSubmitted", playerId, questionId: question.id };
  if (!everyoneAnswered(answered, question.id, context.players)) return step(answered, [submitted]);
  return afterQuestion(answered, [submitted], context);
};

// A board pack with a pack round still to play goes on to it; otherwise the host plans anew.
const nextRound = (state: QuizState): QuizTransition => {
  if (state._tag !== "RoundOver") return reject("WrongPhase", "The round is still running");
  const round = state.round + 1;
  const started: QuizEvent = { _tag: "RoundStarted", round };
  const { board, ...rest } = state;
  if (board !== undefined && currentStage(state.questions, board.played) !== undefined) {
    return step({ ...rest, _tag: "Choosing", round, board }, [started]);
  }
  return step(planRound(round, state.teams), [started]);
};

export const transition = (
  state: QuizState,
  intent: Intent<QuizAction>,
  context: GameContext,
): QuizTransition => {
  const playerId = actingPlayerId(intent.actor);
  if (playerId === undefined) return reject("Invalid", "The quiz has no timed actions");
  return Match.valueTags(intent.action, {
    CreateTeams: ({ teams }) => hostOnly(intent.actor, () => createTeams(state, teams)),
    Configure: ({ questions, board }) =>
      hostOnly(intent.actor, () => configure(state, questions, board === true, context)),
    PickCell: ({ questionId }) => pickCell(state, intent.actor, playerId, questionId),
    SubmitAnswer: (submission) => submitAnswer(state, playerId, submission, context),
    NextRound: () => hostOnly(intent.actor, () => nextRound(state)),
  });
};
