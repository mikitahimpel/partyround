import { createCollection } from "@tanstack/svelte-db";
import type { WsClient, SyncAction } from "$lib/core";

type BufferedCollectionOptions<T extends object> = {
  readonly id: string;
  readonly entity: string;
  readonly getKey: (item: T) => string;
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<T>>;
};

export function createBufferedCollection<T extends object>({
  id,
  entity,
  getKey,
  wsClient,
  fetchInitial,
}: BufferedCollectionOptions<T>) {
  const buffer: Array<{ action: SyncAction; data: T }> = [];
  let ready = false;

  return createCollection({
    id,
    getKey,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        const unsubscribe = wsClient.onEntity<T>(entity, (event) => {
          if (!ready) {
            buffer.push({ action: event.action, data: event.data });
            return;
          }
          begin();
          write({ type: event.action, value: event.data });
          commit();
        });

        fetchInitial()
          .then((items) => {
            begin();
            for (const item of items) {
              write({ type: "insert", value: item });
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
