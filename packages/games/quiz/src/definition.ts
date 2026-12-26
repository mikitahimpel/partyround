import { defineGame } from "@partyround/game-core";
import { QuizAction, QuizEvent, QuizGameConfig, QuizState } from "./schema";
import { MIN_PLAYERS, planRound, transition } from "./transition";
import { projectDisplay, projectPlayer, QuizView } from "./view";

const FIRST_ROUND = 1;

export const Quiz = defineGame({
  id: "quiz",
  minPlayers: MIN_PLAYERS,
  schemas: {
    config: QuizGameConfig,
    state: QuizState,
    action: QuizAction,
    event: QuizEvent,
    playerView: QuizView,
    displayView: QuizView,
  },
  initial: () => planRound(FIRST_ROUND, []),
  transition,
  projectPlayer,
  projectDisplay,
});
