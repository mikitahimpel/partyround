import { createCollection } from "@tanstack/svelte-db";
import type { Game } from "@party-games/schema";
import type { WsClient } from "$lib/core";

interface GameStateCollectionDeps {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<Game | null>;
}

export function createGameStateCollection({ wsClient, fetchInitial }: GameStateCollectionDeps) {
  return createCollection<Game & { id: string }>({
    id: "game-state",
    indexes: { id: "id" },
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        const unsubscribe = wsClient.onEntity<Game>("game", (event) => {
          begin();
          write({ type: "update", value: { ...event.data, id: "current" } });
          commit();
        });

        fetchInitial()
          .then((game) => {
            begin();
            if (game) {
              write({ type: "insert", value: { ...game, id: "current" } });
            }
            commit();
            markReady();
          })
          .catch(() => markReady());

        return unsubscribe;
      },
    },
  });
}
