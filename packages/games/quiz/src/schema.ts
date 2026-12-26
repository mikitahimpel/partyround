import { Schema } from "effect";
import { PlayerId } from "@partyround/game-core";
import { QuizAnswer, QuizQuestion, QuizTeam } from "@partyround/schema";

const MAX_QUESTIONS_PER_ROUND = 50;
const MAX_TEAMS = 8;
const TEXT_ANSWER_MAX_LENGTH = 200;

const Teams = Schema.Array(QuizTeam);
const Questions = Schema.Array(QuizQuestion);
const Answers = Schema.Array(QuizAnswer);

export const QuizState = Schema.TaggedUnion({
  Planning: { round: Schema.Number, teams: Teams },
  Answering: {
    round: Schema.Number,
    teams: Teams,
    questions: Questions,
    answers: Answers,
    index: Schema.Number,
  },
  RoundOver: { round: Schema.Number, teams: Teams, questions: Questions, answers: Answers },
});
export type QuizState = typeof QuizState.Type;

export const QuizAction = Schema.TaggedUnion({
  CreateTeams: { teams: Teams.check(Schema.isMaxLength(MAX_TEAMS)) },
  Configure: {
    questions: Questions.check(Schema.isMinLength(1), Schema.isMaxLength(MAX_QUESTIONS_PER_ROUND)),
  },
  SubmitAnswer: {
    questionId: Schema.String,
    selectedOptionIds: Schema.optional(Schema.Array(Schema.String)),
    textAnswer: Schema.optional(Schema.String.check(Schema.isMaxLength(TEXT_ANSWER_MAX_LENGTH))),
  },
  NextRound: {},
});
export type QuizAction = typeof QuizAction.Type;
export type SubmitAnswer = typeof QuizAction.cases.SubmitAnswer.Type;

export const TeamScore = Schema.Struct({ teamId: Schema.String, score: Schema.Number });
export type TeamScore = typeof TeamScore.Type;

export const QuizEvent = Schema.TaggedUnion({
  TeamsCreated: { teamCount: Schema.Number },
  QuizStarted: { questionCount: Schema.Number },
  AnswerSubmitted: { playerId: PlayerId, questionId: Schema.String },
  QuestionAdvanced: { index: Schema.Number },
  RoundEnded: { round: Schema.Number, teamScores: Schema.Array(TeamScore) },
  RoundStarted: { round: Schema.Number },
});
export type QuizEvent = typeof QuizEvent.Type;

export const QuizGameConfig = Schema.Struct({});
export type QuizGameConfig = typeof QuizGameConfig.Type;
