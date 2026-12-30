import { defineGame } from "@partyround/game-sdk";
import { QuizAction, QuizEvent, QuizGameConfig, QuizState } from "./schema";
import { MIN_PLAYERS, planRound, transition } from "./transition";
import { projectDisplay, projectPlayer, QuizView } from "./view";

const FIRST_ROUND = 1;

export const Quiz = defineGame({
  id: "quiz",
  minPlayers: MIN_PLAYERS,
  host: "plays",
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
