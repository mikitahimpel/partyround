import { defineGame } from "@partyround/game-core";
import { initialState } from "./machine/choosing";
import { transition } from "./machine/transition";
import { MIN_PLAYERS } from "./rules";
import { SignalAction } from "./schema/action";
import { SignalConfig } from "./schema/config";
import { SignalEvent } from "./schema/event";
import { SignalState } from "./schema/state";
import { projectDisplay, projectPlayer } from "./view/project";
import { SignalView } from "./view/view-schema";

export const Signal = defineGame({
  id: "signal",
  minPlayers: MIN_PLAYERS,
  schemas: {
    config: SignalConfig,
    state: SignalState,
    action: SignalAction,
    event: SignalEvent,
    playerView: SignalView,
    displayView: SignalView,
  },
  initial: initialState,
  transition,
  projectPlayer,
  projectDisplay,
});
