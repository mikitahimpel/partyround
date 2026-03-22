import { createCollection } from "@tanstack/svelte-db";
import type { Game } from "@party-games/schema";

export function createGameStateCollection(ws: WebSocket, fetchUrl: string) {
  return createCollection<Game & { id: string }>({
    id: "game-state",
    indexes: { id: "id" },
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        ws.addEventListener("message", (event) => {
          const msg = JSON.parse(event.data);
          if (msg.type !== "sync" || msg.entity !== "game") return;
          begin();
          write({ type: "update", value: { ...msg.data, id: "current" } });
          commit();
        });

        fetch(fetchUrl)
          .then((r) => r.json())
          .then((state: { game: Game | null }) => {
            begin();
            if (state.game) {
              write({ type: "insert", value: { ...state.game, id: "current" } });
            }
            commit();
            markReady();
          })
          .catch(() => markReady());

        return () => {};
      },
    },
  });
}
