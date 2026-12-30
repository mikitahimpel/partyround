import { getContext } from "svelte";

/** The room's column: the lobby's centred stage, or a game phase across the page. */
export type RoomLayout = "stage" | "game";

/** What a skeleton needs to take the loaded room's shape before the room has synced. */
export type RoomShape = {
  readonly layout: RoomLayout;
  /** A game night's room: its progress card stands above the game. */
  readonly night: boolean;
  /** The viewer runs the room: the night card carries the host's buttons. */
  readonly host: boolean;
};

export const ROOM_LAYOUT_KEY = Symbol("room-layout");

const STAGE_SHAPE: RoomShape = { layout: "stage", night: false, host: false };

/** The shape of the RoomFrame around the caller; the lobby's stage outside one. */
export function roomShape(): RoomShape {
  const read = getContext<(() => RoomShape) | undefined>(ROOM_LAYOUT_KEY);
  return read?.() ?? STAGE_SHAPE;
}

const STORAGE_PREFIX = "partyround:room-layout:";

// The server does not say a room's phase until its socket connects, so a reload would draw the
// lobby's skeleton over a game in progress. The layout the viewer last saw for the room is the
// best guess; storage can be missing (a private window), so every access may fail quietly.

/** The layout this browser last showed for the room, if it remembers one. */
export function rememberedRoomLayout(roomCode: string): RoomLayout | null {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_PREFIX + roomCode);
    return stored === "stage" || stored === "game" ? stored : null;
  } catch {
    return null;
  }
}

/** Keeps the layout the room is showing, for the skeleton of the next visit. */
export function rememberRoomLayout(roomCode: string, layout: RoomLayout): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_PREFIX + roomCode, layout);
  } catch {
    // Without storage the next visit falls back to the room's status.
  }
}
