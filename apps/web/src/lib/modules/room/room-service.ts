import { goto } from "$app/navigation";
import type { ApiClient } from "$lib/core";
import type { SessionStore } from "$lib/core";
import type { Room, GameModeId, RoomSettings } from "@party-games/schema";

export interface CreateRoomParams {
  readonly name: string;
  readonly mode: GameModeId;
  readonly settings: RoomSettings;
}

export async function createRoom(apiClient: ApiClient, params: CreateRoomParams): Promise<Room> {
  const room = await apiClient.post<Room>("/rooms", params);
  goto(`/app/room/${room.code}`);
  return room;
}

export async function fetchRoomByCode(apiClient: ApiClient, code: string): Promise<Room> {
  return apiClient.get<Room>(`/rooms/${code}`);
}

export async function joinRoomAsGuest(
  sessionStore: SessionStore,
  code: string,
  displayName: string,
): Promise<void> {
  const response = await fetch(`/api/rooms/${code}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, displayName }),
  });
  const data: { sessionToken?: string; room?: { id?: string } } = await response.json();
  if (data.sessionToken) sessionStore.setToken(data.sessionToken);
  sessionStore.setUserId(data.room?.id ?? "guest");
  goto(`/app/room/${code}`);
}
