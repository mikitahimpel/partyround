import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import LoginFormWrapper from "./login-form.test-wrapper.svelte";
import type { SessionStore } from "$lib/core/session-store";
import type { ApiClient } from "$lib/core/api-client";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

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

function createMockApiClient(): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn(),
    post: vi.fn().mockResolvedValue({ token: "tok-123", user: { id: "u1" } }),
  };
}

describe("LoginForm", () => {
  test("renders login card with title", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    const titles = screen.getAllByText("Host pass");
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  test("renders email and password fields", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Host email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  test("renders sign up link", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Sign up")).toBeTruthy();
  });

  test("renders description text", () => {
    render(LoginFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Use your host email to reopen saved lobbies.")).toBeTruthy();
  });
});
