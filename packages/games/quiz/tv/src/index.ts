import type { QuizView } from "@partyround/game-quiz";
import { defineTvGame } from "@partyround/tv-ui";

import { quizTvModel } from "./model.ts";
import { QuizStage } from "./stage.tsx";

export const quizTv = defineTvGame<QuizView>({ ...quizTvModel, Stage: QuizStage });

export { quizTvModel };
