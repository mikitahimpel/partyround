import { Context } from "effect";
import type { RoomKey } from "../room/room-key";

export interface SessionConfigShape {
  readonly apiUrl: string;
}

export class SessionConfig extends Context.Service<SessionConfig, SessionConfigShape>()(
  "SessionConfig",
) {}

const WEBSOCKET_SCHEMES: Readonly<Record<string, string>> = { "https:": "wss:", "http:": "ws:" };

export const roomSocketUrl = (config: SessionConfigShape, key: RoomKey): string => {
  const url = new URL(`${config.apiUrl.replace(/\/$/, "")}/ws/room/${key.roomCode}`);
  url.protocol = WEBSOCKET_SCHEMES[url.protocol] ?? url.protocol;
  url.searchParams.set("userId", key.playerId);
  url.searchParams.set("mode", key.mode);
  if (key.token) url.searchParams.set("token", key.token);
  return url.toString();
};
