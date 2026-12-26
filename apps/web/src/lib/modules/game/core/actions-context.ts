import { getContext, setContext } from "svelte";
import type { RoomCommand } from "@partyround/game-core";
import type { QuizAction } from "@partyround/game-quiz";
import type { WhoAmIAction } from "@partyround/game-who-am-i";

const ACTIONS_CTX = Symbol("actions-context");

export type GameActionMessage = WhoAmIAction | QuizAction;

export type ActionsContext = {
  readonly sendRoom: (command: RoomCommand) => void;
  readonly sendGame: (action: GameActionMessage) => void;
};

export const setActionsContext = (actions: ActionsContext) => setContext(ACTIONS_CTX, actions);

export const getActionsContext = (): ActionsContext => getContext(ACTIONS_CTX);
