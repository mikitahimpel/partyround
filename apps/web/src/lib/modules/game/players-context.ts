import { getContext, setContext } from "svelte";
import type { createPlayersCollection } from "./collections";

const PLAYERS_CTX = Symbol("players-context");

export interface PlayersContext {
  readonly collection: ReturnType<typeof createPlayersCollection>;
  readonly userId: string;
}

export const setPlayersContext = (ctx: PlayersContext) => setContext(PLAYERS_CTX, ctx);
export const getPlayersContext = (): PlayersContext => getContext(PLAYERS_CTX);
