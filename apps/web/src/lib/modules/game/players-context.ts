import { getContext, setContext } from "svelte";
import type { Collection } from "@tanstack/svelte-db";
import type { Player } from "@party-games/schema";

const PLAYERS_CTX = Symbol("players-context");

export interface PlayersContext {
  readonly collection: Collection<Player>;
  readonly userId: string;
}

export const setPlayersContext = (ctx: PlayersContext) => setContext(PLAYERS_CTX, ctx);
export const getPlayersContext = (): PlayersContext => getContext(PLAYERS_CTX);
