import type {
  GameStatus,
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizAnswer,
  QuizQuestion,
  Role,
} from "@partyround/schema";

export const toPublicQuizQuestion = (question: QuizQuestion): PublicQuizQuestion => {
  const { correctAnswers: _correctAnswers, ...publicQuestion } = question;
  return publicQuestion;
};

const shouldRevealQuizAnswer = (status?: GameStatus) =>
  status === "round-ended" || status === "finished";

export const toPublicQuizAnswer = (
  answer: QuizAnswer,
  viewerUserId: string | undefined,
  status?: GameStatus,
): PublicQuizAnswer => {
  if (shouldRevealQuizAnswer(status)) return answer;

  const publicAnswer = {
    questionId: answer.questionId,
    userId: answer.userId,
    answeredAt: answer.answeredAt,
  };

  if (viewerUserId === answer.userId) {
    return {
      ...publicAnswer,
      selectedOptionIds: answer.selectedOptionIds,
      ...(answer.textAnswer === undefined ? {} : { textAnswer: answer.textAnswer }),
    };
  }

  return publicAnswer;
};

export const shouldShowRoleName = (
  role: Role,
  viewerUserId: string | undefined,
  status?: GameStatus,
) =>
  role.name === null ||
  role.isGuessed ||
  status === "round-ended" ||
  status === "finished" ||
  (viewerUserId !== undefined && role.createdTo !== viewerUserId);

export const toVisibleRole = (
  role: Role,
  viewerUserId: string | undefined,
  status?: GameStatus,
): Role => (shouldShowRoleName(role, viewerUserId, status) ? role : { ...role, name: null });
