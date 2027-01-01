import { Schema } from "effect";
import { PlayerId } from "@partyround/game-sdk";
import { QuizAnswer, QuizQuestion, QuizTeam } from "@partyround/schema";

const MAX_QUESTIONS_PER_ROUND = 50;
const MAX_TEAMS = 8;
const TEXT_ANSWER_MAX_LENGTH = 200;

const Teams = Schema.Array(QuizTeam);
const Questions = Schema.Array(QuizQuestion);
const Answers = Schema.Array(QuizAnswer);

/**
 * A board round's progress: whose turn it is to pick (a team id, or a player id when there are
 * no teams) and the questions already opened, in the order they were picked.
 */
export const Board = Schema.Struct({
  chooser: Schema.String,
  played: Schema.Array(Schema.String),
});
export type Board = typeof Board.Type;

/** A player's points and right answers from the rounds already played. */
export const KeptScore = Schema.Struct({
  playerId: Schema.String,
  points: Schema.Number,
  correct: Schema.Number,
});
export type KeptScore = typeof KeptScore.Type;

/**
 * The rounds already played, which a new round clears from the state: how many questions they
 * had and what each player scored. A game's standings are these plus the current round.
 */
export const Earlier = Schema.Struct({
  questions: Schema.Number,
  scores: Schema.Array(KeptScore),
});
export type Earlier = typeof Earlier.Type;

/**
 * A question once its answer was shown, with the round it was played in and every answer given
 * to it. The game keeps them all, across rounds, so players can look back at any of them.
 */
export const Played = Schema.Struct({
  round: Schema.Number,
  question: QuizQuestion,
  answers: Answers,
});
export type Played = typeof Played.Type;

// Absent in games saved before questions were kept.
const History = Schema.optional(Schema.Array(Played));

export const QuizState = Schema.TaggedUnion({
  Planning: {
    round: Schema.Number,
    teams: Teams,
    earlier: Schema.optional(Earlier),
    history: History,
  },
  Choosing: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: Board,
    earlier: Schema.optional(Earlier),
    history: History,
  },
  Answering: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
    board: Schema.optional(Board),
    earlier: Schema.optional(Earlier),
    history: History,
  },
  // The question at `index` is closed and its answer shown, until the host moves on.
  Revealed: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
    board: Schema.optional(Board),
    earlier: Schema.optional(Earlier),
    history: History,
    /** Until when the answer stays up before a plain Next goes; absent in older saved games. */
    heldUntil: Schema.optional(Schema.Number),
  },
  RoundOver: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    board: Schema.optional(Board),
    earlier: Schema.optional(Earlier),
    history: History,
    /** Until when the round's results stay up before a plain Next round goes. */
    heldUntil: Schema.optional(Schema.Number),
  },
});
export type QuizState = typeof QuizState.Type;

export const QuizAction = Schema.TaggedUnion({
  CreateTeams: { teams: Teams.check(Schema.isMaxLength(MAX_TEAMS)) },
  Configure: {
    questions: Questions.check(Schema.isMinLength(1), Schema.isMaxLength(MAX_QUESTIONS_PER_ROUND)),
    board: Schema.optional(Schema.Boolean),
  },
  PickCell: { questionId: Schema.String },
  SubmitAnswer: {
    questionId: Schema.String,
    selectedOptionIds: Schema.optional(Schema.Array(Schema.String)),
    textAnswer: Schema.optional(Schema.String.check(Schema.isMaxLength(TEXT_ANSWER_MAX_LENGTH))),
  },
  CloseQuestion: {},
  // `early`: the host held the button down to skip the time players get to read the moment.
  NextQuestion: { early: Schema.optional(Schema.Boolean) },
  NextRound: { early: Schema.optional(Schema.Boolean) },
  // Sent by the question's clock when its time limit runs out; a player cannot send it.
  TimeUp: { questionId: Schema.String },
});
export type QuizAction = typeof QuizAction.Type;
export type SubmitAnswer = typeof QuizAction.cases.SubmitAnswer.Type;

/** Why a question closed: every side answered, its time ran out, or the host closed it. */
export const ClosedBy = Schema.Literals(["answered", "time", "host"]);
export type ClosedBy = typeof ClosedBy.Type;

export const TeamScore = Schema.Struct({ teamId: Schema.String, score: Schema.Number });
export type TeamScore = typeof TeamScore.Type;

export const QuizEvent = Schema.TaggedUnion({
  TeamsCreated: { teamCount: Schema.Number },
  QuizStarted: { questionCount: Schema.Number },
  AnswerSubmitted: { playerId: PlayerId, questionId: Schema.String },
  QuestionAdvanced: { index: Schema.Number },
  QuestionRevealed: { questionId: Schema.String, closedBy: ClosedBy },
  CellPicked: { questionId: Schema.String, chooser: Schema.String },
  RoundEnded: { round: Schema.Number, teamScores: Schema.Array(TeamScore) },
  RoundStarted: { round: Schema.Number },
});
export type QuizEvent = typeof QuizEvent.Type;

export const QuizGameConfig = Schema.Struct({});
export type QuizGameConfig = typeof QuizGameConfig.Type;
