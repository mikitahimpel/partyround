import { getContext, setContext } from "svelte";
import type { createGameStateCollection } from "./collections";

const GAME_STATE_CTX = Symbol("game-state-context");

export interface GameStateContext {
  readonly collection: ReturnType<typeof createGameStateCollection>;
}

export const setGameStateContext = (ctx: GameStateContext) => setContext(GAME_STATE_CTX, ctx);
export const getGameStateContext = (): GameStateContext => getContext(GAME_STATE_CTX);
