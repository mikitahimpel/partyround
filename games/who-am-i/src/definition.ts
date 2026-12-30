import { defineGame } from "@partyround/game-sdk";
import { WhoAmIAction, WhoAmIConfig, WhoAmIEvent, WhoAmIState } from "./schema";
import { MIN_PLAYERS, startRound, transition } from "./transition";
import { projectDisplay, projectPlayer, WhoAmIView } from "./view";

const FIRST_ROUND = 1;

export const WhoAmI = defineGame({
  id: "who-am-i",
  minPlayers: MIN_PLAYERS,
  host: "plays",
  schemas: {
    config: WhoAmIConfig,
    state: WhoAmIState,
    action: WhoAmIAction,
    event: WhoAmIEvent,
    playerView: WhoAmIView,
    displayView: WhoAmIView,
  },
  initial: (_config, context) => startRound(FIRST_ROUND, context),
  transition,
  projectPlayer,
  projectDisplay,
});
