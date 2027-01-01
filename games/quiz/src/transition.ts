import { Match } from "effect";
import {
  actingPlayerId,
  isHost,
  isTooSoon,
  RESULTS_HOLD_MS,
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
  stageQuestions,
} from "./board";
import { closedQuestion, openQuestion, revealQuestion, timeUp } from "./reveal";
import { keepRound, scoreAnswer, teamScores } from "./scoring";
import {
  QuizEvent,
  QuizState,
  type Board,
  type Earlier,
  type Played,
  type QuizAction,
  type SubmitAnswer,
} from "./schema";

type QuizTransition = Transition<QuizState, QuizEvent, QuizAction>;
type Answering = Extract<QuizState, { _tag: "Answering" }>;
type Choosing = Extract<QuizState, { _tag: "Choosing" }>;

export const MIN_PLAYERS = 2;

const withEarlier = (earlier: Earlier | undefined) => (earlier === undefined ? {} : { earlier });

const withHistory = (history: ReadonlyArray<Played> | undefined) =>
  history === undefined ? {} : { history };

export const planRound = (
  round: number,
  teams: ReadonlyArray<QuizTeam>,
  earlier?: Earlier,
  history?: ReadonlyArray<Played>,
): QuizState =>
  QuizState.cases.Planning.make({ round, teams, ...withEarlier(earlier), ...withHistory(history) });

const hostOnly = (actor: Actor, run: () => QuizTransition): QuizTransition =>
  isHost(actor) ? run() : reject("NotHost", "Only the host can do this");

const createTeams = (state: QuizState, teams: ReadonlyArray<QuizTeam>): QuizTransition => {
  if (state._tag !== "Planning") return reject("WrongPhase", "Teams are set while planning");
  return step({ ...state, teams }, [
    QuizEvent.cases.TeamsCreated.make({ teamCount: teams.length }),
  ]);
};

const placeQuestions = (questions: ReadonlyArray<QuizQuestion>, round: number) =>
  questions.map((question, position) => ({ ...question, round, position }));

// A board keeps each question's pack round: the board shows one pack round at a time.
const placeOnBoard = (questions: ReadonlyArray<QuizQuestion>) =>
  questions.map((question, position) => ({ ...question, round: stageOf(question), position }));

const canPickFor = (state: Choosing, actor: Actor, playerId: string) =>
  isHost(actor) || sideOf(state.teams, playerId) === state.board.chooser;

const openCell = (
  state: Choosing,
  index: number,
  questionId: string,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition => {
  const { _tag: _choosing, board, ...rest } = state;
  const opened = QuizState.cases.Answering.make({
    ...rest,
    index,
    board: { ...board, played: [...board.played, questionId] },
  });
  const picked = QuizEvent.cases.CellPicked.make({ questionId, chooser: board.chooser });
  return openQuestion(opened, [...events, picked], context);
};

const cellsLeft = (state: Choosing): ReadonlyArray<QuizQuestion> => {
  const stage = currentStage(state.questions, state.board.played);
  if (stage === undefined) return [];
  return stageQuestions(state.questions, stage).filter(
    (question) => !state.board.played.includes(question.id),
  );
};

// A pick among one cell is no choice: the last question on the board opens by itself, for the
// side whose turn it is, so nobody has to tap it.
const offerBoard = (
  state: Choosing,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition => {
  const left = cellsLeft(state);
  const [only] = left;
  if (left.length !== 1 || only === undefined) return step(state, events);
  const index = state.questions.findIndex((question) => question.id === only.id);
  return openCell(state, index, only.id, events, context);
};

const startBoard = (
  state: Extract<QuizState, { _tag: "Planning" }>,
  questions: ReadonlyArray<QuizQuestion>,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition => {
  const sides = sidesOf(state.teams, context.players);
  const choosing = QuizState.cases.Choosing.make({
    round: state.round,
    teams: state.teams,
    questions: placeOnBoard(questions),
    answers: [],
    board: { chooser: sides[0] ?? "", played: [] },
    ...withEarlier(state.earlier),
    ...withHistory(state.history),
  });
  return offerBoard(choosing, events, context);
};

const configure = (
  state: QuizState,
  questions: ReadonlyArray<QuizQuestion>,
  board: boolean,
  context: GameContext,
): QuizTransition => {
  if (state._tag !== "Planning") return reject("WrongPhase", "The quiz is already running");
  const started = QuizEvent.cases.QuizStarted.make({ questionCount: questions.length });
  if (board) return startBoard(state, questions, [started], context);
  const answering = QuizState.cases.Answering.make({
    round: state.round,
    teams: state.teams,
    questions: placeQuestions(questions, state.round),
    answers: [],
    index: 0,
    ...withEarlier(state.earlier),
    ...withHistory(state.history),
  });
  return openQuestion(answering, [started], context);
};

const pickCell = (
  state: QuizState,
  actor: Actor,
  playerId: string,
  questionId: string,
  context: GameContext,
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
  return openCell(state, index, questionId, [], context);
};

const endRound = (
  state: Answering,
  board: Board | undefined,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition => {
  const { _tag: _answering, index: _finished, board: _board, ...rest } = state;
  const heldUntil = context.now + RESULTS_HOLD_MS;
  const over = QuizState.cases.RoundOver.make({
    ...rest,
    ...(board ? { board } : {}),
    heldUntil,
  });
  const ended = QuizEvent.cases.RoundEnded.make({
    round: state.round,
    teamScores: teamScores(state.teams, state.answers),
  });
  return step(over, [...events, ended]);
};

const advance = (
  state: Answering,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition => {
  const index = state.index + 1;
  if (index < state.questions.length) {
    const advanced = QuizEvent.cases.QuestionAdvanced.make({ index });
    return openQuestion({ ...state, index }, [...events, advanced], context);
  }
  return endRound(state, undefined, events, context);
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
    return endRound(state, passed, events, context);
  }
  const { _tag: _answering, index: _closed, board: _board, ...rest } = state;
  return offerBoard(QuizState.cases.Choosing.make({ ...rest, board: passed }), events, context);
};

/** Once a question is done: a board goes back to picking, a plain quiz to the next question. */
export const afterQuestion = (
  state: Answering,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition =>
  state.board === undefined
    ? advance(state, events, context)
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
  const submitted = QuizEvent.cases.AnswerSubmitted.make({ playerId, questionId: question.id });
  if (!everyoneAnswered(answered, question.id, context.players)) return step(answered, [submitted]);
  return revealQuestion(answered, [submitted], "answered", context.now);
};

// The host may close a question early, for a player who dropped out without answering.
const closeQuestion = (state: QuizState, context: GameContext): QuizTransition => {
  if (state._tag !== "Answering") return reject("WrongPhase", "No question is open");
  return revealQuestion(state, [], "host", context.now);
};

const STILL_SHOWN = "Players are still reading; hold the button to move on now";

const nextQuestion = (
  state: QuizState,
  early: boolean | undefined,
  context: GameContext,
): QuizTransition => {
  if (state._tag !== "Revealed") return reject("WrongPhase", "No answer is being shown");
  if (isTooSoon(state.heldUntil, early, context.now)) return reject("Invalid", STILL_SHOWN);
  return afterQuestion(closedQuestion(state), [], context);
};

const timerOnly = (actor: Actor, run: () => QuizTransition): QuizTransition =>
  actor._tag === "Timer" ? run() : reject("Invalid", "Only the question's clock runs out");

// A board pack with a pack round still to play goes on to it, its answers still counting. Otherwise
// the host plans anew and the finished round's points are kept in `earlier`.
const nextRound = (
  state: QuizState,
  early: boolean | undefined,
  context: GameContext,
): QuizTransition => {
  if (state._tag !== "RoundOver") return reject("WrongPhase", "The round is still running");
  if (isTooSoon(state.heldUntil, early, context.now)) return reject("Invalid", STILL_SHOWN);
  const round = state.round + 1;
  const started = QuizEvent.cases.RoundStarted.make({ round });
  const { _tag: _over, board, heldUntil: _heldUntil, ...rest } = state;
  if (board !== undefined && currentStage(state.questions, board.played) !== undefined) {
    const choosing = QuizState.cases.Choosing.make({ ...rest, round, board });
    return offerBoard(choosing, [started], context);
  }
  const earlier = keepRound(state.earlier, state.questions, state.answers);
  return step(planRound(round, state.teams, earlier, state.history), [started]);
};

export const transition = (
  state: QuizState,
  intent: Intent<QuizAction>,
  context: GameContext,
): QuizTransition => {
  const action = intent.action;
  if (action._tag === "TimeUp") {
    return timerOnly(intent.actor, () => timeUp(state, action.questionId, context.now));
  }
  const playerId = actingPlayerId(intent.actor);
  if (playerId === undefined) return reject("Invalid", "The clock only closes questions");
  return Match.valueTags(action, {
    CreateTeams: ({ teams }) => hostOnly(intent.actor, () => createTeams(state, teams)),
    Configure: ({ questions, board }) =>
      hostOnly(intent.actor, () => configure(state, questions, board === true, context)),
    PickCell: ({ questionId }) => pickCell(state, intent.actor, playerId, questionId, context),
    SubmitAnswer: (submission) => submitAnswer(state, playerId, submission, context),
    NextQuestion: ({ early }) => hostOnly(intent.actor, () => nextQuestion(state, early, context)),
    NextRound: ({ early }) => hostOnly(intent.actor, () => nextRound(state, early, context)),
    CloseQuestion: () => hostOnly(intent.actor, () => closeQuestion(state, context)),
  });
};
