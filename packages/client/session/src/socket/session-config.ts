import { Context } from "effect";
import type { DisplayKey } from "../display/display-credentials";
import type { RoomKey } from "../room/room-key";

export interface SessionConfigShape {
  readonly apiUrl: string;
}

export class SessionConfig extends Context.Service<SessionConfig, SessionConfigShape>()(
  "SessionConfig",
) {}

const WEBSOCKET_SCHEMES: Readonly<Record<string, string>> = { "https:": "wss:", "http:": "ws:" };

const socketUrl = (config: SessionConfigShape, path: string) => {
  const url = new URL(`${config.apiUrl.replace(/\/$/, "")}${path}`);
  url.protocol = WEBSOCKET_SCHEMES[url.protocol] ?? url.protocol;
  return url;
};

export const roomSocketUrl = (config: SessionConfigShape, key: RoomKey): string => {
  const url = socketUrl(config, `/ws/room/${key.roomCode}`);
  url.searchParams.set("userId", key.playerId);
  url.searchParams.set("mode", key.mode);
  if (key.token) url.searchParams.set("token", key.token);
  return url.toString();
};

// Browsers cannot set headers on a WebSocket handshake, so the token rides in the query string.
export const displaySocketUrl = (config: SessionConfigShape, key: DisplayKey): string => {
  const url = socketUrl(config, `/ws/room/${encodeURIComponent(key.roomCode)}/display`);
  url.searchParams.set("displayId", key.displayId);
  url.searchParams.set("token", key.token);
  return url.toString();
};
