import { getContext } from "svelte";

/** The room's column: the lobby's centred stage, or a game phase across the page. */
export type RoomLayout = "stage" | "game";

export const ROOM_LAYOUT_KEY = Symbol("room-layout");

/** The layout of the RoomFrame around the caller; the stage outside one. */
export function roomLayout(): RoomLayout {
  const read = getContext<(() => RoomLayout) | undefined>(ROOM_LAYOUT_KEY);
  return read?.() ?? "stage";
}
