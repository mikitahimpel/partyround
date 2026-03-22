import type { ApiClient } from "$lib/core";

export async function fetchMyRooms(apiClient: ApiClient) {
  const response = await apiClient.rooms.$get();
  return response.json();
}
