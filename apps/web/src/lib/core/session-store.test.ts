import { describe, test, expect, beforeEach } from "vitest";
import { createSessionStore } from "./session-store";

describe("SessionStore", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("getToken returns null when no token is set", () => {
    const store = createSessionStore();
    expect(store.getToken()).toBe(null);
  });

  test("setToken and getToken round-trip", () => {
    const store = createSessionStore();
    store.setToken("my-token");
    expect(store.getToken()).toBe("my-token");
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

  test("clear removes token and userId", () => {
    const store = createSessionStore();
    store.setToken("tok");
    store.setUserId("uid");

    store.clear();

    expect(store.getToken()).toBe(null);
    expect(store.getUserId()).toBe(null);
  });
});
