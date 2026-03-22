import { createCollection } from "@tanstack/svelte-db";
import type { Role } from "@party-games/schema";
import type { WsClient } from "$lib/core";

interface RolesCollectionDeps {
  readonly wsClient: WsClient;
}

export function createRolesCollection({ wsClient }: RolesCollectionDeps) {
  return createCollection<Role & { id: string }>({
    id: "roles",
    indexes: { id: "id" },
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        const unsubscribe = wsClient.onEntity<Role>("role", (event) => {
          const role = event.data;
          const id = `${role.createdBy}-${role.createdTo}-${role.round}`;
          begin();
          write({ type: event.action, value: { ...role, id } });
          commit();
        });

        markReady();
        return unsubscribe;
      },
    },
  });
}
