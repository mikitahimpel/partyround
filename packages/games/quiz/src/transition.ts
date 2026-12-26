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
} from "@partyround/game-core";
import type { QuizQuestion, QuizTeam } from "@partyround/schema";
import { scoreAnswer, teamScores } from "./scoring";
import type { QuizAction, QuizEvent, QuizState, SubmitAnswer } from "./schema";

type QuizTransition = Transition<QuizState, QuizEvent, QuizAction>;
type Answering = Extract<QuizState, { _tag: "Answering" }>;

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

const configure = (state: QuizState, questions: ReadonlyArray<QuizQuestion>): QuizTransition => {
  if (state._tag !== "Planning") return reject("WrongPhase", "The quiz is already running");
  const answering: QuizState = {
    _tag: "Answering",
    round: state.round,
    teams: state.teams,
    questions: placeQuestions(questions, state.round),
    answers: [],
    index: 0,
  };
  return step(answering, [{ _tag: "QuizStarted", questionCount: questions.length }]);
};

const advance = (state: Answering, events: ReadonlyArray<QuizEvent>): QuizTransition => {
  const index = state.index + 1;
  if (index < state.questions.length) {
    return step({ ...state, index }, [...events, { _tag: "QuestionAdvanced", index }]);
  }
  const { index: _finished, ...roundOver } = state;
  return step({ ...roundOver, _tag: "RoundOver" }, [
    ...events,
    { _tag: "RoundEnded", round: state.round, teamScores: teamScores(state.teams, state.answers) },
  ]);
};

const everyoneAnswered = (state: Answering, questionId: string, players: ReadonlyArray<string>) => {
  const answered = state.answers.filter((answer) => answer.questionId === questionId).length;
  return answered >= players.length;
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
  const alreadyAnswered = state.answers.some(
    (answer) => answer.questionId === question.id && answer.userId === playerId,
  );
  if (alreadyAnswered) return reject("AlreadyDone", "Answer already submitted");
  const answer = scoreAnswer(question, submission, playerId, context.now);
  const answered = { ...state, answers: [...state.answers, answer] };
  const submitted: QuizEvent = { _tag: "AnswerSubmitted", playerId, questionId: question.id };
  if (!everyoneAnswered(answered, question.id, context.players)) return step(answered, [submitted]);
  return advance(answered, [submitted]);
};

const nextRound = (state: QuizState): QuizTransition => {
  if (state._tag !== "RoundOver") return reject("WrongPhase", "The round is still running");
  const round = state.round + 1;
  return step(planRound(round, state.teams), [{ _tag: "RoundStarted", round }]);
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
    Configure: ({ questions }) => hostOnly(intent.actor, () => configure(state, questions)),
    SubmitAnswer: (submission) => submitAnswer(state, playerId, submission, context),
    NextRound: () => hostOnly(intent.actor, () => nextRound(state)),
  });
};
