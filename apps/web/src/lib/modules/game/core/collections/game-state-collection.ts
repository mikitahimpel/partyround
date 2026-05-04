import { createCollection } from "@tanstack/svelte-db";
import type { Game } from "@party-games/schema";
import type { WsClient } from "$lib/core";

type GameStateCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<Game | null>;
};

export function createGameStateCollection({ wsClient, fetchInitial }: GameStateCollectionDeps) {
  return createCollection<Game>({
    id: "game-state",
    getKey: (_item: Game) => "current",
    singleResult: true,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        const unsubscribe = wsClient.onEntity<Game>("game", (event) => {
          begin();
          write({ type: "update", value: event.data });
          commit();
        });

        fetchInitial()
          .then((game) => {
            if (game) {
              begin();
              write({ type: "insert", value: game });
              commit();
            }
            markReady();
          })
          .catch(() => markReady());

        return unsubscribe;
      },
    },
  });
}
