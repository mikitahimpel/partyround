import { describe, test, expect, vi } from "vitest";
import { fetchMyRooms } from "./dashboard-service";
import type { ApiClient } from "$lib/core/api-client";

describe("dashboard-service", () => {
  test("fetchMyRooms calls apiClient.get with /rooms", async () => {
    const mockRooms = [
      {
        id: "r1",
        code: "ABC",
        name: "Room 1",
        mode: "quiz",
        status: "open",
        maxPlayers: 8,
        createdBy: "u1",
      },
    ];
    const apiClient: ApiClient = {
      fetch: vi.fn(),
      get: vi.fn().mockResolvedValue(mockRooms),
      post: vi.fn(),
    };

    const result = await fetchMyRooms(apiClient);

    expect(apiClient.get).toHaveBeenCalledWith("/rooms");
    expect(result).toEqual(mockRooms);
    expect(result).toHaveLength(1);
  });

  test("fetchMyRooms returns empty array when no rooms", async () => {
    const apiClient: ApiClient = {
      fetch: vi.fn(),
      get: vi.fn().mockResolvedValue([]),
      post: vi.fn(),
    };

    const result = await fetchMyRooms(apiClient);

    expect(result).toEqual([]);
  });
});
