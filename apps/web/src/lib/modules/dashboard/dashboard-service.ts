import type { ApiClient } from "$lib/core";
import type { Room } from "@partyround/schema";

export async function fetchMyRooms(apiClient: ApiClient): Promise<ReadonlyArray<Room>> {
  return apiClient.call((api) => api.rooms.list());
}
