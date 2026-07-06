import { createCollection } from "@tanstack/svelte-db";
import type { Game } from "@partyround/schema";
import type { WsClient } from "$lib/core";

type GameStateCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<Game | null>;
};

export function createGameStateCollection({ wsClient, fetchInitial }: GameStateCollectionDeps) {
  const buffer: Game[] = [];
  let ready = false;
  let loadingSnapshot = false;
  let loadGeneration = 0;

  return createCollection<Game>({
    id: "game-state",
    getKey: (_item: Game) => "current",
    singleResult: true,
    sync: {
      sync: ({ begin, write, commit, markReady, truncate }) => {
        const markReadyOnce = () => {
          if (ready) return;
          ready = true;
          markReady();
        };

        const writeEvent = (game: Game) => {
          begin();
          write({ type: "update", value: game });
          commit();
        };

        const flushBuffer = () => {
          const bufferedGames = buffer.splice(0);
          for (const game of bufferedGames) {
            writeEvent(game);
          }
        };

        const loadSnapshot = (replaceExisting: boolean) => {
          const generation = ++loadGeneration;
          loadingSnapshot = true;
          buffer.length = 0;

          fetchInitial()
            .then((game) => {
              if (generation !== loadGeneration) return;

              if (replaceExisting || game) {
                begin();
                if (replaceExisting) {
                  truncate();
                }
                if (game) {
                  write({ type: "insert", value: game });
                }
                commit();
              }

              loadingSnapshot = false;
              markReadyOnce();
              flushBuffer();
            })
            .catch(() => {
              if (generation !== loadGeneration) return;

              loadingSnapshot = false;
              markReadyOnce();
              flushBuffer();
            });
        };

        const unsubscribeEntity = wsClient.onEntity<Game>("game", (event) => {
          if (!ready || loadingSnapshot) {
            buffer.push(event.data);
            return;
          }
          writeEvent(event.data);
        });

        const unsubscribeReconnect = wsClient.onReconnect(() => loadSnapshot(true));

        loadSnapshot(false);

        return () => {
          unsubscribeEntity();
          unsubscribeReconnect();
          loadGeneration += 1;
          loadingSnapshot = false;
          ready = false;
          buffer.length = 0;
        };
      },
    },
  });
}
