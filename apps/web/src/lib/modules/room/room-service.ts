import type { ApiClient } from "$lib/core";
import type { Room, GameModeId, RoomSettings } from "@party-games/schema";

export interface CreateRoomParams {
  readonly name: string;
  readonly mode: GameModeId;
  readonly settings: RoomSettings;
}

export async function createRoom(apiClient: ApiClient, params: CreateRoomParams): Promise<Room> {
  return apiClient.post<Room>("/rooms", params);
}

export async function fetchRoomByCode(apiClient: ApiClient, code: string): Promise<Room> {
  return apiClient.get<Room>(`/rooms/${code}`);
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
  const data: { sessionToken?: string; room?: { id?: string } } = await response.json();
  return {
    sessionToken: data.sessionToken ?? "",
    userId: data.room?.id ?? "guest",
  };
}
