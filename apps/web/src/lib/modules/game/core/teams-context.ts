import { getContext, setContext } from "svelte";
import type { createTeamsCollection } from "./collections";

const TEAMS_CTX = Symbol("teams-context");

export type TeamsContext = {
  readonly collection: ReturnType<typeof createTeamsCollection>;
};

export const setTeamsContext = (ctx: TeamsContext) => setContext(TEAMS_CTX, ctx);
export const getTeamsContext = (): TeamsContext => getContext(TEAMS_CTX);
