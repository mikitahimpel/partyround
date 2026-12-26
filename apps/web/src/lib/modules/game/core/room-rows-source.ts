import type { GameModeId } from "@partyround/schema";
import { createListeners, type WsClient } from "$lib/core";
import type { RoomRowsSource } from "./collections";
import { toRoomRows, type RoomRows } from "./room-rows";

// Collections created after the first snapshot still start from the latest rows.
export function createRoomRowsSource(wsClient: WsClient, mode: GameModeId): RoomRowsSource {
  const listeners = createListeners<RoomRows>();
  let latest: RoomRows | undefined;
  wsClient.onSnapshot((room) => {
    latest = toRoomRows(mode, room);
    listeners.emit(latest);
  });
  return {
    subscribe: (listener) => {
      if (latest) listener(latest);
      return listeners.add(listener);
    },
  };
}
