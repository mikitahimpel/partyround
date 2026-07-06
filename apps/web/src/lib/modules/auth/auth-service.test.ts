import { beforeEach, describe, test, expect, vi } from "vitest";
import { login, signup, logout } from "./auth-service";
import type { ApiClient, SessionStore } from "$lib/core";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

const { goto } = await import("$app/navigation");

function createMockSessionStore(): SessionStore {
  let userId: string | null = null;
  let token: string | null = null;
  return {
    getToken: () => token,
    setToken: (value: string) => {
      token = value;
    },
    getUserId: () => userId,
    setUserId: (id: string) => {
      userId = id;
    },
    clear: () => {
      userId = null;
      token = null;
    },
    getLocale: () => "en",
    setLocale: async () => {},
  };
}

function createMockApiClient(response: unknown): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn(),
    post: vi.fn().mockResolvedValue(response),
  };
}

describe("auth-service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("login calls API and stores userId", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({ user: { id: "u1" }, token: "tok-1" });

    await login(apiClient, sessionStore, "test@example.com", "password123");

    expect(apiClient.post).toHaveBeenCalledWith("/auth/sign-in/email", {
      email: "test@example.com",
      password: "password123",
    });
    expect(sessionStore.getUserId()).toBe("u1");
    expect(sessionStore.getToken()).toBe("tok-1");
    expect(goto).toHaveBeenCalledWith("/app/dashboard");
  });

  test("login returns to a safe app redirect", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({ user: { id: "u1" }, token: "tok-1" });

    await login(apiClient, sessionStore, "test@example.com", "password123", {
      redirectTo: "/app/room/create?mode=quiz",
    });

    expect(goto).toHaveBeenCalledWith("/app/room/create?mode=quiz");
  });

  test("login ignores unsafe redirects", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({ user: { id: "u1" }, token: "tok-1" });

    await login(apiClient, sessionStore, "test@example.com", "password123", {
      redirectTo: "https://example.com/phish",
    });

    expect(goto).toHaveBeenCalledWith("/app/dashboard");
  });

  test("signup calls API and stores userId", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({ user: { id: "u2" }, token: "tok-2" });

    await signup(apiClient, sessionStore, "John", "john@example.com", "pass456");

    expect(apiClient.post).toHaveBeenCalledWith("/auth/sign-up/email", {
      name: "John",
      email: "john@example.com",
      password: "pass456",
    });
    expect(sessionStore.getUserId()).toBe("u2");
    expect(sessionStore.getToken()).toBe("tok-2");
    expect(goto).toHaveBeenCalledWith("/app/dashboard");
  });

  test("signup returns to a safe app redirect", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({ user: { id: "u2" }, token: "tok-2" });

    await signup(apiClient, sessionStore, "John", "john@example.com", "pass456", {
      redirectTo: "/app/room/create?mode=who-am-i",
    });

    expect(goto).toHaveBeenCalledWith("/app/room/create?mode=who-am-i");
  });

  test("logout clears session and navigates to home", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({});
    sessionStore.setUserId("existing-user");
    sessionStore.setToken("existing-token");

    await logout(apiClient, sessionStore);

    expect(apiClient.post).toHaveBeenCalledWith("/auth/sign-out", {});
    expect(sessionStore.getUserId()).toBe(null);
    expect(sessionStore.getToken()).toBe(null);
    expect(goto).toHaveBeenCalledWith("/");
  });
});
