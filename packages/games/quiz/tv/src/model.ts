import type { QuizView } from "@partyround/game-quiz";
import { defineTvGameModel } from "@partyround/tv-ui/model";

import { quizBoard } from "./board.ts";
import { quizDemo } from "./demo.ts";
import { quizEyebrow } from "./stage-model.ts";

export const quizTvModel = defineTvGameModel<QuizView>({
  title: "Quiz",
  eyebrow: quizEyebrow,
  board: quizBoard,
  demo: quizDemo,
});

export { quizBoard };
