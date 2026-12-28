import type { QuizView } from "@partyround/game-quiz";
import { defineTvGame } from "@partyround/tvos-ui";

import { quizDisplay } from "@partyround/display-quiz";
import { QuizStage } from "./stage.tsx";

export const quizTv = defineTvGame<QuizView>({ ...quizDisplay, Stage: QuizStage });
