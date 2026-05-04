import type { Role } from "@party-games/schema";
import type { WsClient } from "$lib/core";
import { createBufferedCollection } from "./create-buffered-collection";

type RolesCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<Role>>;
};

const getRoleKey = (role: Role) => `${role.createdBy}-${role.createdTo}-${role.round}`;

export function createRolesCollection({ wsClient, fetchInitial }: RolesCollectionDeps) {
  return createBufferedCollection<Role>({
    id: "roles",
    entity: "role",
    getKey: (item: Role) => getRoleKey(item),
    wsClient,
    fetchInitial,
  });
}
