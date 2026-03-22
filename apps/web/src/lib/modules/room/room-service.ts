import type { ApiClient } from "$lib/core";
import type { GameModeId, RoomSettings } from "@party-games/schema";

export interface CreateRoomParams {
  readonly name: string;
  readonly mode: GameModeId;
  readonly settings: RoomSettings;
}

export async function createRoom(apiClient: ApiClient, params: CreateRoomParams) {
  const response = await apiClient.rooms.$post({ json: params });
  return response.json();
}

export async function fetchRoomByCode(apiClient: ApiClient, code: string) {
  const response = await apiClient.rooms[":code"].$get({ param: { code } });
  return response.json();
}

export interface JoinRoomResult {
  readonly sessionToken: string;
  readonly userId: string;
}

export async function joinRoomAsGuest(code: string, displayName: string): Promise<JoinRoomResult> {
  const response = await fetch(`/api/rooms/${code}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, displayName }),
  });
  const data = await response.json();
  return {
    sessionToken: data.sessionToken,
    userId: data.room?.id ?? "guest",
  };
}
