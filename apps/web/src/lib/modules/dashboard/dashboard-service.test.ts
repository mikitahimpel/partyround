import { describe, test, expect } from "vitest";
import { createRecordingApiClient } from "$lib/core/api-client.test-support";
import { fetchMyRooms } from "./dashboard-service";

const room = {
  id: "r1",
  code: "ABC",
  name: "Room 1",
  mode: "quiz",
  status: "open",
  maxPlayers: 8,
  createdBy: "u1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

describe("dashboard-service", () => {
  test("fetchMyRooms lists the user's rooms", async () => {
    const { apiClient, requests } = createRecordingApiClient(() => Response.json([room]));

    const result = await fetchMyRooms(apiClient);

    expect(requests[0]).toMatchObject({ method: "GET", path: "/api/rooms" });
    expect(result).toEqual([room]);
  });

  test("fetchMyRooms returns an empty list when there are no rooms", async () => {
    const { apiClient } = createRecordingApiClient(() => Response.json([]));

    expect(await fetchMyRooms(apiClient)).toEqual([]);
  });
});
