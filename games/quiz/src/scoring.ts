import type { QuizAnswer, QuizQuestion, QuizTeam } from "@partyround/schema";
import { pointsOf as questionPoints } from "./board";
import type { Earlier, KeptScore, SubmitAnswer, TeamScore } from "./schema";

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

const keptOf = (earlier: Earlier | undefined, playerId: string): KeptScore =>
  earlier?.scores.find((kept) => kept.playerId === playerId) ?? { playerId, points: 0, correct: 0 };

const playersOf = (earlier: Earlier | undefined, answers: ReadonlyArray<QuizAnswer>) => [
  ...new Set([
    ...(earlier?.scores.map((kept) => kept.playerId) ?? []),
    ...answers.map((answer) => answer.userId),
  ]),
];

/** The rounds played so far, with a finished round's questions and answers added in. */
export const keepRound = (
  earlier: Earlier | undefined,
  questions: ReadonlyArray<QuizQuestion>,
  answers: ReadonlyArray<QuizAnswer>,
): Earlier => ({
  questions: (earlier?.questions ?? 0) + questions.length,
  scores: playersOf(earlier, answers).map((playerId) => {
    const kept = keptOf(earlier, playerId);
    const own = answers.filter((answer) => answer.userId === playerId);
    return {
      playerId,
      points: kept.points + pointsOf(answers, playerId),
      correct: kept.correct + own.filter((answer) => answer.isCorrect).length,
    };
  }),
});
