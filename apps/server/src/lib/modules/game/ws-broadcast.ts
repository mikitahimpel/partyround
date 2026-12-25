import { Context, Effect, Layer } from "effect";
import type { ServerMessage } from "@partyround/schema/ws/server-message";

export class WsBroadcast extends Context.Service<
  WsBroadcast,
  {
    readonly broadcast: (msg: ServerMessage) => Effect.Effect<void>;
    readonly broadcastPerUser: (
      makeMessage: (userId: string | undefined) => ServerMessage | undefined,
    ) => Effect.Effect<void>;
    readonly send: (ws: WebSocket, msg: ServerMessage) => Effect.Effect<void>;
  }
>()("WsBroadcast") {}

const getSocketUserId = (ws: WebSocket) => {
  const attachment = (
    ws as WebSocket & {
      deserializeAttachment?: () => { userId?: string } | undefined;
    }
  ).deserializeAttachment?.();
  return attachment?.userId;
};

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
    broadcastPerUser: (makeMessage) =>
      Effect.sync(() => {
        for (const ws of getWebSockets()) {
          const msg = makeMessage(getSocketUserId(ws));
          if (!msg) continue;

          try {
            ws.send(JSON.stringify(msg));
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
