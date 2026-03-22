import type { ApiClient } from "$lib/core";
import type { Room } from "@party-games/schema";

export async function fetchMyRooms(apiClient: ApiClient): Promise<ReadonlyArray<Room>> {
  return apiClient.get<Room[]>("/rooms");
}
