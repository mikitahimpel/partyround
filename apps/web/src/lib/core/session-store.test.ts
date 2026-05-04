import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { createSessionStore } from "./session-store";

describe("SessionStore", () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("getUserId returns null when no userId is set", () => {
    const store = createSessionStore();
    expect(store.getUserId()).toBe(null);
  });

  test("setUserId and getUserId round-trip", () => {
    const store = createSessionStore();
    store.setUserId("user-42");
    expect(store.getUserId()).toBe("user-42");
  });

  test("clear removes userId", () => {
    const store = createSessionStore();
    store.setUserId("uid");
    store.setToken("token");
    store.clear();
    expect(store.getUserId()).toBe(null);
    expect(store.getToken()).toBe(null);
  });

  test("setToken and getToken round-trip", () => {
    const store = createSessionStore();
    store.setToken("token-42");
    expect(store.getToken()).toBe("token-42");
  });
});
