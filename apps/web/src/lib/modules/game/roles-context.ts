import { getContext, setContext } from "svelte";
import type { createRolesCollection } from "./collections";

const ROLES_CTX = Symbol("roles-context");

export interface RolesContext {
  readonly collection: ReturnType<typeof createRolesCollection>;
}

export const setRolesContext = (ctx: RolesContext) => setContext(ROLES_CTX, ctx);
export const getRolesContext = (): RolesContext => getContext(ROLES_CTX);
