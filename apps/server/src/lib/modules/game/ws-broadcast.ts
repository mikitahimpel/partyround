import { Context, Effect, Layer } from "effect";
import type { ServerMessage } from "@party-games/schema/ws/server-message";

export class WsBroadcast extends Context.Tag("WsBroadcast")<
  WsBroadcast,
  {
    readonly broadcast: (msg: ServerMessage) => Effect.Effect<void>;
    readonly send: (ws: WebSocket, msg: ServerMessage) => Effect.Effect<void>;
  }
>() {}

export const makeWsBroadcastLayer = (getWebSockets: () => WebSocket[]) =>
  Layer.succeed(WsBroadcast, {
    broadcast: (msg) =>
      Effect.sync(() => {
        const data = JSON.stringify(msg);
        for (const ws of getWebSockets()) {
          try {
            ws.send(data);
          } catch {
            /* socket already closed */
          }
        }
      }),
    send: (ws, msg) =>
      Effect.sync(() => {
        try {
          ws.send(JSON.stringify(msg));
        } catch {
          /* closed socket */
        }
      }),
  });
