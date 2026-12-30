import { getContext, setContext } from "svelte";

/** Where a player goes when they leave the room: their dashboard, or the home page for a guest. */
export type RoomExit = { readonly href: string; readonly label: string };

const ROOM_EXIT = Symbol("room-exit");

/** The room page names its way out once, for every game screen inside it. */
export const setRoomExit = (exit: () => RoomExit) => setContext(ROOM_EXIT, exit);

/** The room's way out, or `fallback` outside a room page (previews, tests). */
export const getRoomExit = (fallback: RoomExit): (() => RoomExit) =>
  getContext<(() => RoomExit) | undefined>(ROOM_EXIT) ?? (() => fallback);
