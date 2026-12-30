import type { QuizAnswer, QuizQuestion, QuizTeam } from "@partyround/schema";
import { pointsOf as questionPoints } from "./board";
import type { SubmitAnswer, TeamScore } from "./schema";

const normalize = (text: string) => text.trim().toLowerCase();

const submittedText = (question: QuizQuestion, submission: SubmitAnswer) =>
  question.controlType === "text-input"
    ? (submission.textAnswer ?? submission.selectedOptionIds?.[0])
    : submission.textAnswer;

const submittedSelection = (question: QuizQuestion, submission: SubmitAnswer) => {
  if (question.controlType !== "text-input") return submission.selectedOptionIds ?? [];
  const text = submittedText(question, submission);
  return text && normalize(text) ? [normalize(text)] : [];
};

const isCorrectSelection = (question: QuizQuestion, selection: ReadonlyArray<string>) => {
  if (question.controlType === "text-input") {
    return question.correctAnswers.some((answer) => normalize(answer) === selection[0]);
  }
  const sameSize = selection.length === question.correctAnswers.length;
  return sameSize && selection.every((id) => question.correctAnswers.includes(id));
};

export const scoreAnswer = (
  question: QuizQuestion,
  submission: SubmitAnswer,
  userId: string,
  answeredAt: number,
  value: number = questionPoints(question),
): QuizAnswer => {
  const selectedOptionIds = submittedSelection(question, submission);
  const isCorrect = isCorrectSelection(question, selectedOptionIds);
  const textAnswer = submittedText(question, submission);
  return {
    questionId: question.id,
    userId,
    selectedOptionIds,
    ...(textAnswer === undefined ? {} : { textAnswer }),
    answeredAt,
    isCorrect,
    points: isCorrect ? value : 0,
  };
};

const pointsOf = (answers: ReadonlyArray<QuizAnswer>, playerId: string) =>
  answers
    .filter((answer) => answer.userId === playerId)
    .reduce((sum, answer) => sum + answer.points, 0);

export const teamScores = (
  teams: ReadonlyArray<QuizTeam>,
  answers: ReadonlyArray<QuizAnswer>,
): ReadonlyArray<TeamScore> =>
  teams.map((team) => ({
    teamId: team.id,
    score: team.playerIds.reduce((sum, playerId) => sum + pointsOf(answers, playerId), 0),
  }));
