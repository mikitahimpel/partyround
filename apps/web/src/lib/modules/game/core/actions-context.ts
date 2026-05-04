import { getContext, setContext } from "svelte";
import type { WsClient } from "$lib/core";

const ACTIONS_CTX = Symbol("actions-context");

export type ActionsContext = {
  readonly sendAction: (action: string, payload: unknown) => void;
};

export const setActionsContext = (wsClient: Pick<WsClient, "sendAction">) =>
  setContext(ACTIONS_CTX, {
    sendAction: wsClient.sendAction,
  } satisfies ActionsContext);

export const getActionsContext = (): ActionsContext => getContext(ACTIONS_CTX);
