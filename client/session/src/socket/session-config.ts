import { Context } from "effect";
import { ROOM_PROTOCOL_VERSION } from "@partyround/game-sdk";
import type { DisplayKey } from "../display/display-credentials";
import type { RoomKey } from "../room/room-key";

export interface SessionConfigShape {
  readonly apiUrl: string;
}

export class SessionConfig extends Context.Service<SessionConfig, SessionConfigShape>()(
  "SessionConfig",
) {}

type QueryParam = readonly [name: string, value: string | null];

// React Native's URL has no `protocol` setter and its `searchParams` never write back into the
// URL, so socket URLs are built as strings: the TV app dials the same sockets as the web.
const webSocketBase = (apiUrl: string) =>
  apiUrl.replace(/\/+$/, "").replace(/^http(s?):/i, "ws$1:");

const queryOf = (params: ReadonlyArray<QueryParam>) =>
  params
    .flatMap(([name, value]) => (value === null ? [] : [`${name}=${encodeURIComponent(value)}`]))
    .join("&");

const socketUrl = (config: SessionConfigShape, path: string, params: ReadonlyArray<QueryParam>) =>
  `${webSocketBase(config.apiUrl)}${path}?${queryOf(params)}`;

export const roomSocketUrl = (config: SessionConfigShape, key: RoomKey): string =>
  socketUrl(config, `/ws/room/${key.roomCode}`, [
    ["userId", key.playerId],
    ["mode", key.mode],
    ["token", key.token || null],
    // Protocol 2: the room's own message comes beside the game's.
    ["v", String(ROOM_PROTOCOL_VERSION)],
  ]);

// Browsers cannot set headers on a WebSocket handshake, so the token rides in the query string.
// A display without an id watches the room by its code alone: the room sends it the TV's
// public view, read only.
export const displaySocketUrl = (config: SessionConfigShape, key: DisplayKey): string =>
  socketUrl(config, `/ws/room/${encodeURIComponent(key.roomCode)}/display`, [
    ["displayId", key.displayId || null],
    ["token", key.token || null],
  ]);
