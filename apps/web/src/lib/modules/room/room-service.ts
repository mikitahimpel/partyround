import { goto } from "$app/navigation";
import type { ApiClient, SessionStore } from "$lib/core";
import type { Room, GameModeId, RoomSettings } from "@party-games/schema";

export type CreateRoomParams = {
  readonly name: string;
  readonly mode: GameModeId;
  readonly settings: RoomSettings;
};

export async function createRoom(apiClient: ApiClient, params: CreateRoomParams): Promise<Room> {
  const room = await apiClient.post<Room>("/rooms", params);
  await goto(`/app/room/${room.code}`);
  return room;
}

export async function fetchRoomByCode(apiClient: ApiClient, code: string): Promise<Room> {
  return apiClient.get<Room>(`/rooms/${code}`);
}

export async function joinRoomAsGuest(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  code: string,
  displayName: string,
): Promise<void> {
  const data = await apiClient.post<{ userId?: string; token?: string }>(`/rooms/${code}/join`, {
    code,
    displayName,
  });
  sessionStore.setUserId(data.userId ?? "guest");
  if (data.token) sessionStore.setToken(data.token);
  await goto(`/app/room/${code}`, { invalidateAll: true });
}
