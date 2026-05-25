import { createCollection } from "@tanstack/svelte-db";

export type TestCollectionOptions<T extends object> = {
  id: string;
  items: ReadonlyArray<T>;
  getKey: (item: T) => string;
};

export function createTestCollection<T extends object>(options: TestCollectionOptions<T>) {
  return createCollection<T>({
    id: options.id,
    getKey: options.getKey,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        begin();
        for (const item of options.items) {
          write({ type: "insert", value: item });
        }
        commit();
        markReady();
        return () => {};
      },
    },
  });
}

export function createSingleResultTestCollection<T extends object>(
  options: Omit<TestCollectionOptions<T>, "items"> & { item: T | null },
) {
  return createCollection<T>({
    id: options.id,
    getKey: options.getKey,
    singleResult: true,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        if (options.item) {
          begin();
          write({ type: "insert", value: options.item });
          commit();
        }
        markReady();
        return () => {};
      },
    },
  });
}
