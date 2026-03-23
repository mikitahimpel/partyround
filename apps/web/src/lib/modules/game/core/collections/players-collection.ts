import { createCollection } from "@tanstack/svelte-db";
import type { Player } from "@party-games/schema";
import type { WsClient, SyncAction } from "$lib/core";

interface PlayersCollectionDeps {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<Player>>;
}

export function createPlayersCollection({ wsClient, fetchInitial }: PlayersCollectionDeps) {
  const buffer: Array<{ action: SyncAction; data: Player }> = [];
  let ready = false;

  return createCollection({
    id: "players",
    getKey: (item: Player) => item.userId,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        const unsubscribe = wsClient.onEntity<Player>("player", (event) => {
          if (!ready) {
            buffer.push({ action: event.action, data: event.data });
            return;
          }
          begin();
          write({ type: event.action, value: event.data });
          commit();
        });

        fetchInitial()
          .then((players) => {
            begin();
            for (const player of players) {
              write({ type: "insert", value: player });
            }
            commit();

            for (const buffered of buffer) {
              begin();
              write({ type: buffered.action, value: buffered.data });
              commit();
            }
            ready = true;
            markReady();
          })
          .catch(() => markReady());

        return unsubscribe;
      },
    },
  });
}
