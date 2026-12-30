import { defineGame } from "@partyround/game-sdk";
import { initialState } from "./machine/setup";
import { transition } from "./machine/transition";
import { MIN_PLAYERS } from "./rules";
import { BoardAction } from "./schema/action";
import { BoardConfig } from "./schema/config";
import { BoardEvent } from "./schema/event";
import { BoardState } from "./schema/state";
import { projectDisplay, projectPlayer } from "./view/project";
import { BoardView } from "./view/view-schema";

export const Board = defineGame({
  id: "board",
  minPlayers: MIN_PLAYERS,
  schemas: {
    config: BoardConfig,
    state: BoardState,
    action: BoardAction,
    event: BoardEvent,
    playerView: BoardView,
    displayView: BoardView,
  },
  initial: initialState,
  transition,
  projectPlayer,
  projectDisplay,
});
