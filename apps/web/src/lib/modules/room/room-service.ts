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
  goto(`/app/room/${room.code}`);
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
  const data = await apiClient.post<{ sessionToken?: string; userId?: string }>(
    `/rooms/${code}/join`,
    {
      code,
      displayName,
    },
  );
  if (data.sessionToken) sessionStore.setToken(data.sessionToken);
  sessionStore.setUserId(data.userId ?? "guest");
  goto(`/app/room/${code}`);
}
