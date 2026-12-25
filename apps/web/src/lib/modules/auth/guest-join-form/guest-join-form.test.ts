import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import GuestJoinFormWrapper from "./guest-join-form.test-wrapper.svelte";
import type { SessionStore } from "$lib/core";
import { createRecordingApiClient } from "$lib/core/api-client.test-support";

const joinedRoom = {
  id: "r1",
  code: "ABC123",
  name: "Lobby",
  mode: "who-am-i",
  status: "created",
  maxPlayers: 8,
  createdBy: "host-1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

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

function createMockApiClient() {
  return createRecordingApiClient(() =>
    Response.json({ room: joinedRoom, userId: "guest-1", token: "guest-token" }),
  );
}

describe("GuestJoinForm", () => {
  test("renders the form with input and button", () => {
    render(GuestJoinFormWrapper, {
      props: {
        roomCode: "ABC123",
        sessionStore: createMockSessionStore(),
        apiClient: createMockApiClient().apiClient,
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
        apiClient: createMockApiClient().apiClient,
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
        apiClient: createMockApiClient().apiClient,
      },
    });

    const input = screen.getByLabelText("Stage name");
    await fireEvent.input(input, { target: { value: "John" } });

    const button = screen.getByText("Enter room");
    expect(button).toHaveProperty("disabled", false);
  });

  test("clicking enter room posts the guest join request", async () => {
    const { apiClient, requests } = createMockApiClient();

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
      expect(requests[0]).toMatchObject({
        method: "POST",
        path: "/api/rooms/ABC123/join",
        body: { code: "ABC123", displayName: "John" },
      }),
    );
  });
});
