import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import GuestJoinFormWrapper from "./__test__/guest-join-form-wrapper.svelte";
import type { SessionStore, ApiClient } from "$lib/core";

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
    post: vi.fn().mockResolvedValue({}),
  };
}

describe("GuestJoinForm", () => {
  test("renders the form with input and button", () => {
    render(GuestJoinFormWrapper, {
      props: {
        roomCode: "ABC123",
        sessionStore: createMockSessionStore(),
        apiClient: createMockApiClient(),
      },
    });

    expect(screen.getByLabelText("Your Name")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter your name")).toBeTruthy();
    expect(screen.getByText("Join Game")).toBeTruthy();
  });

  test("submit button is disabled when input is empty", () => {
    render(GuestJoinFormWrapper, {
      props: {
        roomCode: "ABC123",
        sessionStore: createMockSessionStore(),
        apiClient: createMockApiClient(),
      },
    });

    const button = screen.getByText("Join Game");
    expect(button).toHaveProperty("disabled", true);
  });

  test("submit button is enabled when name is entered", async () => {
    render(GuestJoinFormWrapper, {
      props: {
        roomCode: "ABC123",
        sessionStore: createMockSessionStore(),
        apiClient: createMockApiClient(),
      },
    });

    const input = screen.getByLabelText("Your Name");
    await fireEvent.input(input, { target: { value: "John" } });

    const button = screen.getByText("Join Game");
    expect(button).toHaveProperty("disabled", false);
  });
});
