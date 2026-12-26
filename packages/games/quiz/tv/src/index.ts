import type { QuizView } from "@partyround/game-quiz";
import { defineTvGame } from "@partyround/tv-ui";

import { quizDisplay } from "@partyround/game-quiz-display";
import { QuizStage } from "./stage.tsx";

export const quizTv = defineTvGame<QuizView>({ ...quizDisplay, Stage: QuizStage });
