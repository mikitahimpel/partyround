import { defineGame } from "@partyround/game-sdk";
import { initialState } from "./machine/setup";
import { transition } from "./machine/transition";
import { MIN_CONTESTANTS } from "./rules";
import { BoardAction } from "./schema/action";
import { BoardConfig } from "./schema/config";
import { BoardEvent } from "./schema/event";
import { BoardState } from "./schema/state";
import { projectDisplay, projectPlayer } from "./view/project";
import { BoardView } from "./view/view-schema";

export const Board = defineGame({
  id: "board",
  // The room's host presents and judges; only contestants get ready and count.
  minPlayers: MIN_CONTESTANTS,
  host: "presents",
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
  judged: (id, verdict) => BoardAction.cases.JudgeAnswered.make({ id, verdict }),
});
