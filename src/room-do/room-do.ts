import { DurableObject } from "cloudflare:workers"
import { Effect, Layer } from "effect"
import { PlayerServiceLive } from "./services/player-service.js"
import { GameServiceLive } from "./services/game-service.js"
import { makeWsBroadcastLayer } from "./services/ws-broadcast.js"
import { WhoAmIEngineLive } from "./services/engine/who-am-i.js"
import { handleConnect, handleDisconnect, handleWsMessage } from "./ws/handler.js"
import { getInitialState } from "./routes/state.js"
import { runWithLayer } from "../lib/run-effect.js"

/**
 * Room Durable Object — one instance per room.
 * Uses Effect runtime for all game logic.
 *
 * Each WebSocket connection stores userId in its attachment.
 */
export class RoomDO extends DurableObject {
  #getLayer() {
    // TODO: Use @effect/sql-sqlite-do for DO SQLite → Drizzle integration
    // For now, we'd need to create a custom SqlClient from ctx.storage
    // This is a placeholder that will be completed when the DO SQLite layer is ready
    const broadcastLayer = makeWsBroadcastLayer(() =>
      this.ctx.getWebSockets() as unknown as WebSocket[],
    )

    // Build the full DO layer
    // NOTE: The SqliteDrizzle dependency needs the DO SQLite adapter
    // For now we compose what we can
    return Layer.mergeAll(
      PlayerServiceLive,
      GameServiceLive,
      WhoAmIEngineLive,
    ).pipe(
      Layer.provideMerge(broadcastLayer),
      // TODO: Layer.provide(doSqliteLayer)
    )
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    // WebSocket upgrade
    if (request.headers.get("Upgrade") === "websocket") {
      const userId = url.searchParams.get("userId")
      if (!userId) {
        return new Response("Missing userId", { status: 400 })
      }

      const pair = new WebSocketPair()
      const [client, server] = Object.values(pair)

      // Store userId in WebSocket attachment
      server.serializeAttachment({ userId })
      this.ctx.acceptWebSocket(server)

      // Handle connection
      try {
        await runWithLayer(handleConnect(userId), this.#getLayer())
      } catch (e) {
        server.close()
        return new Response(String(e), { status: 403 })
      }

      return new Response(null, { status: 101, webSocket: client })
    }

    // HTTP: initial state fetch
    if (url.pathname.endsWith("/state")) {
      try {
        const state = await runWithLayer(getInitialState, this.#getLayer())
        return Response.json(state)
      } catch {
        return Response.json({ game: null, players: [] })
      }
    }

    return new Response("Not Found", { status: 404 })
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string") return

    const attachment = ws.deserializeAttachment() as { userId?: string }
    const userId = attachment?.userId
    if (!userId) return

    try {
      const result = await runWithLayer(handleWsMessage(userId, message), this.#getLayer())
      if (result) {
        ws.send(JSON.stringify(result))
      }
    } catch (e) {
      ws.send(JSON.stringify({ type: "error", message: String(e) }))
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = ws.deserializeAttachment() as { userId?: string }
    const userId = attachment?.userId
    if (!userId) return

    try {
      await runWithLayer(handleDisconnect(userId), this.#getLayer())
    } catch {
      // ignore disconnect errors
    }
  }

  async webSocketError(_ws: WebSocket, error: unknown): Promise<void> {
    console.error("WebSocket error:", error)
  }
}
