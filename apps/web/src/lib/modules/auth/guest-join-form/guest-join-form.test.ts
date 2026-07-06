import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import GuestJoinFormWrapper from "./guest-join-form.test-wrapper.svelte";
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
    getLocale: () => "en",
    setLocale: async () => {},
  };
}

function createMockApiClient(): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn(),
    post: vi.fn().mockResolvedValue({ userId: "guest-1", token: "guest-token" }),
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

    expect(screen.getByLabelText("Stage name")).toBeTruthy();
    expect(screen.getByPlaceholderText("What should friends call you?")).toBeTruthy();
    expect(screen.getByText("Enter room")).toBeTruthy();
    expect(screen.getByText("Add a stage name to enter this room.")).toBeTruthy();
  });

  test("submit button is disabled when input is empty", () => {
    render(GuestJoinFormWrapper, {
      props: {
        roomCode: "ABC123",
        sessionStore: createMockSessionStore(),
        apiClient: createMockApiClient(),
      },
    });

    const button = screen.getByText("Enter room");
    expect(button).toHaveProperty("disabled", true);
    expect(button.getAttribute("aria-describedby")).toBe("guest-join-submit-helper");
    expect(document.getElementById("guest-join-submit-helper")?.textContent).toBe(
      "Add a stage name to enter this room.",
    );
  });

  test("submit button is enabled when name is entered", async () => {
    render(GuestJoinFormWrapper, {
      props: {
        roomCode: "ABC123",
        sessionStore: createMockSessionStore(),
        apiClient: createMockApiClient(),
      },
    });

    const input = screen.getByLabelText("Stage name");
    await fireEvent.input(input, { target: { value: "John" } });

    const button = screen.getByText("Enter room");
    expect(button).toHaveProperty("disabled", false);
  });

  test("clicking enter room posts the guest join request", async () => {
    const apiClient = createMockApiClient();

    render(GuestJoinFormWrapper, {
      props: {
        roomCode: "ABC123",
        sessionStore: createMockSessionStore(),
        apiClient,
      },
    });

    const input = screen.getByLabelText("Stage name");
    await fireEvent.input(input, { target: { value: " John " } });
    await fireEvent.click(screen.getByText("Enter room"));

    await vi.waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith("/rooms/ABC123/join", {
        code: "ABC123",
        displayName: "John",
      }),
    );
  });
});
