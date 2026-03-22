import { Context, Effect, Layer } from "effect"
import type { ServerMessage } from "@party-games/schema/ws/server-message"

export class WsBroadcast extends Context.Tag("WsBroadcast")<
  WsBroadcast,
  {
    /** Broadcast a sync message to all connected WebSockets */
    readonly broadcast: (msg: ServerMessage) => Effect.Effect<void>
    /** Send a message to a specific WebSocket */
    readonly send: (ws: WebSocket, msg: ServerMessage) => Effect.Effect<void>
  }
>() {}

/**
 * Creates a WsBroadcast layer from a function that returns all connected WebSockets.
 */
export const makeWsBroadcastLayer = (getWebSockets: () => WebSocket[]) =>
  Layer.succeed(WsBroadcast, {
    broadcast: (msg) =>
      Effect.sync(() => {
        const data = JSON.stringify(msg)
        for (const ws of getWebSockets()) {
          try {
            ws.send(data)
          } catch {
            // ignore closed sockets
          }
        }
      }),
    send: (ws, msg) =>
      Effect.sync(() => {
        try {
          ws.send(JSON.stringify(msg))
        } catch {
          // ignore
        }
      }),
  })
