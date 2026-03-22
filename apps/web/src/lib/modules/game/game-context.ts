import { getContext, setContext } from "svelte";
import type { Collection } from "@tanstack/svelte-db";
import type { Player, Game, Role } from "@party-games/schema";

const GAME_CTX = Symbol("game-context");

export interface GameContext {
  readonly playersCollection: Collection<Player>;
  readonly gameStateCollection: Collection<Game & { id: string }>;
  readonly rolesCollection: Collection<Role & { id: string }>;
  readonly ws: WebSocket;
  readonly userId: string;
  readonly sendAction: (action: string, payload: unknown) => void;
}

export const setGameContext = (ctx: GameContext) => setContext(GAME_CTX, ctx);
export const getGameContext = (): GameContext => getContext(GAME_CTX);
