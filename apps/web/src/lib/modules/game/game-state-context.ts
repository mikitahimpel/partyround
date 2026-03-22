import { getContext, setContext } from "svelte";
import type { Collection } from "@tanstack/svelte-db";
import type { Game } from "@party-games/schema";

const GAME_STATE_CTX = Symbol("game-state-context");

export interface GameStateContext {
  readonly collection: Collection<Game & { id: string }>;
}

export const setGameStateContext = (ctx: GameStateContext) => setContext(GAME_STATE_CTX, ctx);
export const getGameStateContext = (): GameStateContext => getContext(GAME_STATE_CTX);
