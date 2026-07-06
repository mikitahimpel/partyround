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
  let loadingSnapshot = false;
  let loadGeneration = 0;

  return createCollection({
    id,
    getKey,
    sync: {
      sync: ({ collection, begin, write, commit, markReady, truncate }) => {
        const markReadyOnce = () => {
          if (ready) return;
          ready = true;
          markReady();
        };

        const writeEvent = (
          event: { action: SyncAction; data: T },
          options?: { upsertInsert?: boolean },
        ) => {
          const type =
            options?.upsertInsert && event.action === "insert" && collection.has(getKey(event.data))
              ? "update"
              : event.action;
          begin();
          write({ type, value: event.data });
          commit();
        };

        const flushBuffer = () => {
          const bufferedEvents = buffer.splice(0);
          for (const buffered of bufferedEvents) {
            writeEvent(buffered, { upsertInsert: true });
          }
        };

        const loadSnapshot = (replaceExisting: boolean) => {
          const generation = ++loadGeneration;
          loadingSnapshot = true;
          buffer.length = 0;

          fetchInitial()
            .then((items) => {
              if (generation !== loadGeneration) return;

              begin();
              if (replaceExisting) {
                truncate();
              }
              for (const item of items) {
                write({ type: "insert", value: item });
              }
              commit();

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

        const unsubscribeEntity = wsClient.onEntity<T>(entity, (event) => {
          if (!ready || loadingSnapshot) {
            buffer.push({ action: event.action, data: event.data });
            return;
          }
          writeEvent(event);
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
