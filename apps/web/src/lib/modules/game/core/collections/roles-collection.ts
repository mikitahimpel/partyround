import { createCollection } from "@tanstack/svelte-db";
import type { Role } from "@party-games/schema";
import type { WsClient } from "$lib/core";

interface RolesCollectionDeps {
  readonly wsClient: WsClient;
}

const getRoleKey = (role: Role) => `${role.createdBy}-${role.createdTo}-${role.round}`;

export function createRolesCollection({ wsClient }: RolesCollectionDeps) {
  return createCollection({
    id: "roles",
    getKey: (item: Role) => getRoleKey(item),
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        const unsubscribe = wsClient.onEntity<Role>("role", (event) => {
          begin();
          write({ type: event.action, value: event.data });
          commit();
        });

        markReady();
        return unsubscribe;
      },
    },
  });
}
