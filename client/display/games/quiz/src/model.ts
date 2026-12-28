import type { QuizView } from "@partyround/game-quiz";
import { defineDisplayGameModel } from "@partyround/display-model";

import { quizBoard } from "./board.ts";
import { quizDemo } from "./demo.ts";
import { quizEyebrow } from "./stage-model.ts";

export const quizDisplay = defineDisplayGameModel<QuizView>({
  title: "Quiz",
  eyebrow: quizEyebrow,
  board: quizBoard,
  demo: quizDemo,
});
