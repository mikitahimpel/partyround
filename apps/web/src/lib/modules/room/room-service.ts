import { goto } from "$app/navigation";
import type { ApiClient, SessionStore } from "$lib/core";
import type { CreateRoomPayload } from "@partyround/protocol";
import type { Room } from "@partyround/schema";

export type CreateRoomParams = CreateRoomPayload;

export async function createRoom(apiClient: ApiClient, params: CreateRoomParams): Promise<Room> {
  const room = await apiClient.call((api) => api.rooms.create({ payload: params }));
  await goto(`/app/room/${room.code}`);
  return room;
}

export async function fetchRoomByCode(apiClient: ApiClient, code: string): Promise<Room> {
  return apiClient.call((api) => api.rooms.get({ params: { code } }));
}

export async function joinRoomAsGuest(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  code: string,
  displayName: string,
): Promise<void> {
  const joined = await apiClient.call((api) =>
    api.rooms.join({ params: { code }, payload: { code, displayName } }),
  );
  sessionStore.setUserId(joined.userId);
  sessionStore.setToken(joined.token);
  await goto(`/app/room/${code}`, { invalidateAll: true });
}
