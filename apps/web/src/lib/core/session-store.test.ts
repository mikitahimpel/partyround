import { describe, test, expect, beforeEach } from "vitest";
import { createSessionStore } from "./session-store";

describe("SessionStore", () => {
  beforeEach(() => {
    localStorage.clear();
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
    store.clear();
    expect(store.getUserId()).toBe(null);
  });
});
