import type { QuizView } from "@partyround/game-quiz";
import type { PublicQuizAnswer, PublicQuizQuestion } from "@partyround/schema";
import { type DisplayDemoBeat, demoPictureIds, demoPlayerIds } from "@partyround/display-model";

const ROUND = 1;
const POINTS = 10;

const olympics: PublicQuizQuestion = {
  id: "q-olympics",
  question: "Which city hosted the first modern Olympic Games?",
  controlType: "single-select",
  difficulty: "medium",
  image: { imageId: demoPictureIds.athens, alt: "A marble stadium under a blue sky" },
  options: [
    { id: "o-paris", label: "Paris" },
    { id: "o-athens", label: "Athens" },
    { id: "o-london", label: "London" },
    { id: "o-rome", label: "Rome" },
  ],
};

const planets: PublicQuizQuestion = {
  id: "q-planets",
  question: "Which planet has the most moons?",
  controlType: "single-select",
  difficulty: "hard",
  options: [
    {
      id: "o-jupiter",
      label: "Jupiter",
      image: { imageId: demoPictureIds.jupiter, alt: "Jupiter" },
    },
    { id: "o-saturn", label: "Saturn", image: { imageId: demoPictureIds.saturn, alt: "Saturn" } },
    {
      id: "o-neptune",
      label: "Neptune",
      image: { imageId: demoPictureIds.neptune, alt: "Neptune" },
    },
    { id: "o-mars", label: "Mars", image: { imageId: demoPictureIds.mars, alt: "Mars" } },
  ],
};

const questions = [olympics, planets];

// While a question is open the TV sees who answered, never what.
const hidden = (questionId: string, userId: string): PublicQuizAnswer => ({
  questionId,
  userId,
  answeredAt: 0,
});

const scored = (questionId: string, userId: string, index: number): PublicQuizAnswer => ({
  ...hidden(questionId, userId),
  isCorrect: index % 2 === 0,
  points: index % 2 === 0 ? POINTS : 0,
});

const answering = (index: number, answeredBy: number): QuizView => ({
  _tag: "Answering",
  round: ROUND,
  teams: [],
  questions,
  answers: demoPlayerIds.slice(0, answeredBy).map((id) => hidden(questions[index]!.id, id)),
  index,
});

const over: QuizView = {
  _tag: "RoundOver",
  round: ROUND,
  teams: [],
  questions,
  answers: questions.flatMap((question) =>
    demoPlayerIds.map((id, index) => scored(question.id, id, index)),
  ),
};

export const quizDemo: ReadonlyArray<DisplayDemoBeat<QuizView>> = [
  () => ({ _tag: "Planning", round: ROUND, teams: [] }),
  () => answering(0, 1),
  () => answering(0, 4),
  () => answering(1, 2),
  () => over,
];
