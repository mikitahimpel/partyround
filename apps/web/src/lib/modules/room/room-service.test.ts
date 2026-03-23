import { describe, test, expect, vi } from "vitest";
import { createRoom, fetchRoomByCode } from "./room-service";
import type { ApiClient } from "$lib/core/api-client";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

const { goto } = await import("$app/navigation");

function createMockApiClient(response: unknown): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn().mockResolvedValue(response),
    post: vi.fn().mockResolvedValue(response),
  };
}

describe("room-service", () => {
  test("createRoom calls post and navigates", async () => {
    const room = {
      id: "r1",
      code: "ABC123",
      name: "Test Room",
      mode: "quiz",
      status: "created",
      maxPlayers: 8,
      createdBy: "u1",
    };
    const apiClient = createMockApiClient(room);

    const result = await createRoom(apiClient, {
      name: "Test Room",
      mode: "quiz",
      settings: { maxPlayers: 8 },
    });

    expect(apiClient.post).toHaveBeenCalledWith("/rooms", {
      name: "Test Room",
      mode: "quiz",
      settings: { maxPlayers: 8 },
    });
    expect(result.code).toBe("ABC123");
    expect(goto).toHaveBeenCalledWith("/app/room/ABC123");
  });

  test("fetchRoomByCode calls get with correct path", async () => {
    const room = { id: "r1", code: "XYZ789", name: "Found Room" };
    const apiClient = createMockApiClient(room);

    const result = await fetchRoomByCode(apiClient, "XYZ789");

    expect(apiClient.get).toHaveBeenCalledWith("/rooms/XYZ789");
    expect(result.code).toBe("XYZ789");
  });
});
