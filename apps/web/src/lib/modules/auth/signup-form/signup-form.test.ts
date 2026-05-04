import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import SignupFormWrapper from "./signup-form.test-wrapper.svelte";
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
    post: vi.fn().mockResolvedValue({ token: "tok-456", user: { id: "u2" } }),
  };
}

describe("SignupForm", () => {
  test("renders sign up card with title", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    const titles = screen.getAllByText("Create host pass");
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  test("renders name, email, and password fields", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Host name")).toBeTruthy();
    expect(screen.getByLabelText("Host email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  test("renders description text", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Save your rooms and start the first lobby faster.")).toBeTruthy();
  });

  test("renders login link", () => {
    render(SignupFormWrapper, {
      props: { sessionStore: createMockSessionStore(), apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Sign in")).toBeTruthy();
  });
});
