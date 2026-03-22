import { createCollection } from "@tanstack/svelte-db";
import type { Role } from "@party-games/schema";

export function createRolesCollection(ws: WebSocket) {
  return createCollection<Role & { id: string }>({
    id: "roles",
    indexes: { id: "id" },
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        ws.addEventListener("message", (event) => {
          const msg = JSON.parse(event.data);
          if (msg.type !== "sync" || msg.entity !== "role") return;
          const role = msg.data as Role;
          const id = `${role.createdBy}-${role.createdTo}-${role.round}`;
          begin();
          write({ type: msg.action, value: { ...role, id } });
          commit();
        });

        markReady();
        return () => {};
      },
    },
  });
}
