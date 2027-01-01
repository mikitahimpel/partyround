import type { QuizQuestion } from "@partyround/schema";

/**
 * A generated question as a pack stores it: the room's question without its place in the run,
 * and without the fields the model left out, since a pack's optional fields take no `undefined`.
 */
export const packQuestionOf = (question: QuizQuestion) => ({
  id: question.id,
  question: question.question,
  controlType: question.controlType,
  options: question.options.map((option) => ({
    id: option.id,
    label: option.label,
    ...(option.image ? { image: option.image } : {}),
  })),
  correctAnswers: question.correctAnswers,
  difficulty: question.difficulty,
  ...(question.image ? { image: question.image } : {}),
  ...(question.category ? { category: question.category } : {}),
  ...(question.round === undefined ? {} : { round: question.round }),
  ...(question.explanation ? { explanation: question.explanation } : {}),
  ...(question.timeLimit === undefined ? {} : { timeLimit: question.timeLimit }),
  ...(question.points === undefined ? {} : { points: question.points }),
});
