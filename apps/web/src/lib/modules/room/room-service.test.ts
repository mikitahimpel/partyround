import { describe, test, expect, vi } from "vitest";
import { createRecordingApiClient } from "$lib/core/api-client.test-support";
import { createRoom, fetchRoomByCode, joinRoomAsGuest } from "./room-service";
import type { SessionStore } from "$lib/core";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

const { goto } = await import("$app/navigation");

const room = {
  id: "r1",
  code: "ABC123",
  name: "Test Room",
  mode: "quiz",
  status: "created",
  maxPlayers: 8,
  createdBy: "u1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

const sessionStore = () => ({
  setUserId: vi.fn(),
  setToken: vi.fn(),
});

describe("room-service", () => {
  test("createRoom posts the room and navigates to it", async () => {
    const { apiClient, requests } = createRecordingApiClient(() => Response.json(room));
    const params = { name: "Test Room", mode: "quiz" as const, settings: { maxPlayers: 8 } };

    const result = await createRoom(apiClient, params);

    expect(requests[0]).toMatchObject({ method: "POST", path: "/api/rooms", body: params });
    expect(result.code).toBe("ABC123");
    expect(goto).toHaveBeenCalledWith("/app/room/ABC123");
  });

  test("fetchRoomByCode reads the room by its code", async () => {
    const { apiClient, requests } = createRecordingApiClient(() => Response.json(room));

    const result = await fetchRoomByCode(apiClient, "ABC123");

    expect(requests[0]).toMatchObject({ method: "GET", path: "/api/rooms/ABC123" });
    expect(result).toEqual(room);
  });

  test("joinRoomAsGuest stores the guest session and enters the room", async () => {
    const { apiClient, requests } = createRecordingApiClient(() =>
      Response.json({ room, userId: "guest-1", token: "guest-token" }),
    );
    const store = sessionStore();

    await joinRoomAsGuest(apiClient, store as unknown as SessionStore, "ABC123", "Ann");

    expect(requests[0]?.body).toEqual({ code: "ABC123", displayName: "Ann" });
    expect(store.setUserId).toHaveBeenCalledWith("guest-1");
    expect(store.setToken).toHaveBeenCalledWith("guest-token");
    expect(goto).toHaveBeenCalledWith("/app/room/ABC123", { invalidateAll: true });
  });
});
