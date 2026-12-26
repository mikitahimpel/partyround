import { createCollection } from "@tanstack/svelte-db";
import type { RoomRows } from "../room-rows";

export type RoomRowsSource = {
  readonly subscribe: (listener: (rows: RoomRows) => void) => () => void;
};

type SnapshotCollectionOptions<T extends object> = {
  readonly id: string;
  readonly getKey: (item: T) => string;
  readonly select: (rows: RoomRows) => ReadonlyArray<T>;
  readonly source: RoomRowsSource;
};

type SyncWriter<T> = {
  readonly write: (
    message: { type: "insert" | "update"; value: T } | { type: "delete"; key: string },
  ) => void;
};

const writeDiff = <T extends object>(
  existingKeys: ReadonlyArray<string>,
  items: ReadonlyArray<T>,
  getKey: (item: T) => string,
  writer: SyncWriter<T>,
) => {
  const nextKeys = new Set(items.map(getKey));
  for (const key of existingKeys) {
    if (!nextKeys.has(key)) writer.write({ type: "delete", key });
  }
  for (const item of items) {
    const type = existingKeys.includes(getKey(item)) ? "update" : "insert";
    writer.write({ type, value: item });
  }
};

const snapshotSync = <T extends object>(options: SnapshotCollectionOptions<T>) => ({
  // Each snapshot replaces the collection: rows that left are deleted, the rest upserted.
  sync: ({ collection, begin, write, commit, markReady }: SyncParams<T>) =>
    options.source.subscribe((rows) => {
      begin();
      writeDiff([...collection.keys()], options.select(rows), options.getKey, { write });
      commit();
      markReady();
    }),
});

type SyncParams<T extends object> = {
  readonly collection: { keys: () => IterableIterator<string> };
  readonly begin: () => void;
  readonly write: SyncWriter<T>["write"];
  readonly commit: () => void;
  readonly markReady: () => void;
};

export const createSnapshotCollection = <T extends object>(options: SnapshotCollectionOptions<T>) =>
  createCollection<T, string>({
    id: options.id,
    getKey: options.getKey,
    sync: snapshotSync(options),
  });

export const createSnapshotItem = <T extends object>(options: SnapshotCollectionOptions<T>) =>
  createCollection<T, string>({
    id: options.id,
    getKey: options.getKey,
    singleResult: true,
    sync: snapshotSync(options),
  });
