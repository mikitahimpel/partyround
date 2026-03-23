import { describe, test, expect, vi } from "vitest";
import { login, signup, logout } from "./auth-service";
import type { ApiClient } from "$lib/core/api-client";
import type { SessionStore } from "$lib/core/session-store";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

const { goto } = await import("$app/navigation");

function createMockSessionStore(): SessionStore {
  let token: string | null = null;
  let userId: string | null = null;
  return {
    getToken: () => token,
    setToken: (t: string) => {
      token = t;
    },
    getUserId: () => userId,
    setUserId: (id: string) => {
      userId = id;
    },
    clear: () => {
      token = null;
      userId = null;
    },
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
  test("login calls API and stores token", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({ token: "tok-123", user: { id: "u1" } });

    await login(apiClient, sessionStore, "test@example.com", "password123");

    expect(apiClient.post).toHaveBeenCalledWith("/api/auth/sign-in/email", {
      email: "test@example.com",
      password: "password123",
    });
    expect(sessionStore.getToken()).toBe("tok-123");
    expect(sessionStore.getUserId()).toBe("u1");
    expect(goto).toHaveBeenCalledWith("/app/dashboard");
  });

  test("signup calls API and stores token", async () => {
    const sessionStore = createMockSessionStore();
    const apiClient = createMockApiClient({ token: "tok-456", user: { id: "u2" } });

    await signup(apiClient, sessionStore, "John", "john@example.com", "pass456");

    expect(apiClient.post).toHaveBeenCalledWith("/api/auth/sign-up/email", {
      name: "John",
      email: "john@example.com",
      password: "pass456",
    });
    expect(sessionStore.getToken()).toBe("tok-456");
    expect(sessionStore.getUserId()).toBe("u2");
    expect(goto).toHaveBeenCalledWith("/app/dashboard");
  });

  test("logout clears session and navigates to home", async () => {
    const sessionStore = createMockSessionStore();
    sessionStore.setToken("existing-token");
    sessionStore.setUserId("existing-user");

    await logout(sessionStore);

    expect(sessionStore.getToken()).toBe(null);
    expect(sessionStore.getUserId()).toBe(null);
    expect(goto).toHaveBeenCalledWith("/");
  });
});
