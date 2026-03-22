import { getContext, setContext } from "svelte";
import type { Collection } from "@tanstack/svelte-db";
import type { Role } from "@party-games/schema";

const ROLES_CTX = Symbol("roles-context");

export interface RolesContext {
  readonly collection: Collection<Role & { id: string }>;
}

export const setRolesContext = (ctx: RolesContext) => setContext(ROLES_CTX, ctx);
export const getRolesContext = (): RolesContext => getContext(ROLES_CTX);
