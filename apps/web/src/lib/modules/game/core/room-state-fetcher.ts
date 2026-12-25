import type { ApiClient } from "$lib/core";
import type { RoomState } from "@partyround/protocol";

export type { RoomState };

export async function fetchRoomState(apiClient: ApiClient, roomCode: string): Promise<RoomState> {
  return apiClient.call((api) => api.games.state({ params: { code: roomCode } }));
}
