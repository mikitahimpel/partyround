import { afterEach, describe, expect, test, vi } from "vitest";
import type { Game } from "@partyround/schema";
import type { SyncEvent, WsClient, WsError } from "$lib/core";
import {
  createBufferedCollection,
  createGameStateCollection,
} from "$lib/modules/game/core/collections";

type TestRow = {
  readonly id: string;
  readonly value: number;
};

class FakeWsClient implements WsClient {
  private entityListeners = new Map<string, Set<(event: SyncEvent<unknown>) => void>>();
  private reconnectListeners = new Set<() => void>();

  sendAction = vi.fn();

  onEntity<T>(entity: string, callback: (event: SyncEvent<T>) => void) {
    if (!this.entityListeners.has(entity)) {
      this.entityListeners.set(entity, new Set());
    }
    const listener = callback as (event: SyncEvent<unknown>) => void;
    this.entityListeners.get(entity)!.add(listener);
    return () => this.entityListeners.get(entity)?.delete(listener);
  }

  onConnectionChange(_callback: (connected: boolean) => void) {
    return () => {};
  }

  whenConnected() {
    return Promise.resolve();
  }

  onReconnect(callback: () => void) {
    this.reconnectListeners.add(callback);
    return () => this.reconnectListeners.delete(callback);
  }

  onError(_callback: (error: WsError) => void) {
    return () => {};
  }

  close() {}

  emitEntity<T>(entity: string, event: SyncEvent<T>) {
    for (const listener of this.entityListeners.get(entity) ?? []) {
      listener(event as SyncEvent<unknown>);
    }
  }

  emitReconnect() {
    for (const listener of this.reconnectListeners) {
      listener();
    }
  }
}

const collections: Array<{ cleanup: () => Promise<void> }> = [];
let collectionId = 0;

function trackCollection<T extends { cleanup: () => Promise<void> }>(collection: T) {
  collections.push(collection);
  return collection;
}

function nextCollectionId() {
  collectionId += 1;
  return `test-buffered-${collectionId}`;
}

function rowIds(collection: { keys: () => IterableIterator<string | number> }) {
  return [...collection.keys()].sort();
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

afterEach(async () => {
  await Promise.all(collections.splice(0).map((collection) => collection.cleanup()));
});

describe("createBufferedCollection", () => {
  test("replaces stale rows with a fresh snapshot on reconnect", async () => {
    const wsClient = new FakeWsClient();
    const snapshots: TestRow[][] = [[{ id: "a", value: 1 }], [{ id: "b", value: 2 }]];
    const fetchInitial = vi.fn(async () => snapshots.shift() ?? []);
    const collection = trackCollection(
      createBufferedCollection<TestRow>({
        id: nextCollectionId(),
        entity: "row",
        getKey: (item) => item.id,
        wsClient,
        fetchInitial,
      }),
    );

    await collection.preload();
    expect(rowIds(collection)).toEqual(["a"]);

    wsClient.emitEntity("row", { action: "insert", data: { id: "c", value: 3 } });
    expect(rowIds(collection)).toEqual(["a", "c"]);

    wsClient.emitReconnect();

    await vi.waitFor(() => expect(rowIds(collection)).toEqual(["b"]));
    expect(fetchInitial).toHaveBeenCalledTimes(2);
    expect(collection.get("a")).toBeUndefined();
    expect(collection.get("c")).toBeUndefined();
  });

  test("clears stale rows when reconnect snapshot is a valid empty array", async () => {
    const wsClient = new FakeWsClient();
    const fetchInitial = vi
      .fn<() => Promise<TestRow[]>>()
      .mockResolvedValueOnce([{ id: "a", value: 1 }])
      .mockResolvedValueOnce([]);
    const collection = trackCollection(
      createBufferedCollection<TestRow>({
        id: nextCollectionId(),
        entity: "row",
        getKey: (item) => item.id,
        wsClient,
        fetchInitial,
      }),
    );

    await collection.preload();
    expect(rowIds(collection)).toEqual(["a"]);

    wsClient.emitReconnect();

    await vi.waitFor(() => expect(rowIds(collection)).toEqual([]));
    expect(fetchInitial).toHaveBeenCalledTimes(2);
  });

  test("preserves existing rows when reconnect snapshot rejects", async () => {
    const wsClient = new FakeWsClient();
    const fetchInitial = vi
      .fn<() => Promise<TestRow[]>>()
      .mockResolvedValueOnce([{ id: "a", value: 1 }])
      .mockRejectedValueOnce(new Error("state refresh failed"));
    const collection = trackCollection(
      createBufferedCollection<TestRow>({
        id: nextCollectionId(),
        entity: "row",
        getKey: (item) => item.id,
        wsClient,
        fetchInitial,
      }),
    );
    let truncates = 0;
    collection.on("truncate", () => {
      truncates += 1;
    });

    await collection.preload();
    expect(rowIds(collection)).toEqual(["a"]);

    wsClient.emitReconnect();
    await vi.waitFor(() => expect(fetchInitial).toHaveBeenCalledTimes(2));
    await Promise.resolve();

    expect(rowIds(collection)).toEqual(["a"]);
    expect(collection.isReady()).toBe(true);
    expect(truncates).toBe(0);
  });

  test("buffers entity events while reconnect snapshot is loading", async () => {
    const wsClient = new FakeWsClient();
    const reconnectSnapshot = deferred<TestRow[]>();
    const fetchInitial = vi
      .fn<() => Promise<TestRow[]>>()
      .mockResolvedValueOnce([{ id: "a", value: 1 }])
      .mockReturnValueOnce(reconnectSnapshot.promise);
    const collection = trackCollection(
      createBufferedCollection<TestRow>({
        id: nextCollectionId(),
        entity: "row",
        getKey: (item) => item.id,
        wsClient,
        fetchInitial,
      }),
    );

    await collection.preload();
    wsClient.emitReconnect();
    wsClient.emitEntity("row", { action: "insert", data: { id: "c", value: 3 } });

    expect(rowIds(collection)).toEqual(["a"]);

    reconnectSnapshot.resolve([{ id: "b", value: 2 }]);

    await vi.waitFor(() => expect(rowIds(collection)).toEqual(["b", "c"]));
    expect(collection.get("c")).toEqual({ id: "c", value: 3 });
  });
});

describe("createGameStateCollection", () => {
  test("preserves existing game state when reconnect snapshot rejects", async () => {
    const wsClient = new FakeWsClient();
    const fetchInitial = vi
      .fn<() => Promise<Game | null>>()
      .mockResolvedValueOnce({ status: "waiting", activeRound: null, activeRolePosition: null })
      .mockRejectedValueOnce(new Error("state refresh failed"));
    const collection = trackCollection(
      createGameStateCollection({
        wsClient,
        fetchInitial,
      }),
    );
    let truncates = 0;
    collection.on("truncate", () => {
      truncates += 1;
    });

    await collection.preload();
    expect(collection.get("current")).toMatchObject({ status: "waiting" });

    wsClient.emitReconnect();
    await vi.waitFor(() => expect(fetchInitial).toHaveBeenCalledTimes(2));
    await Promise.resolve();

    expect(collection.get("current")).toMatchObject({ status: "waiting" });
    expect(collection.isReady()).toBe(true);
    expect(truncates).toBe(0);
  });

  test("clears existing game state when reconnect snapshot is null", async () => {
    const wsClient = new FakeWsClient();
    const snapshots: Array<Game | null> = [
      { status: "waiting", activeRound: null, activeRolePosition: null },
      null,
    ];
    const fetchInitial = vi.fn(async () => snapshots.shift() ?? null);
    const collection = trackCollection(
      createGameStateCollection({
        wsClient,
        fetchInitial,
      }),
    );

    await collection.preload();
    expect(collection.get("current")).toMatchObject({ status: "waiting" });

    wsClient.emitReconnect();

    await vi.waitFor(() => expect(collection.get("current")).toBeUndefined());
    expect(fetchInitial).toHaveBeenCalledTimes(2);
  });
});
