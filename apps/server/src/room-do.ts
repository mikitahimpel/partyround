import { DurableObject } from "cloudflare:workers"
import { Layer } from "effect"
import {
  PlayerServiceLive,
  PlayerRepositoryLive,
  GameServiceLive,
  GameRepositoryLive,
  RoleRepositoryLive,
  QuizRepositoryLive,
  makeWsBroadcastLayer,
  WhoAmIEngineLive,
  handleConnect,
  handleDisconnect,
  handleWsMessage,
  getInitialState,
} from "./lib/modules/game"
import { runWithLayer } from "./lib/run-effect"

export class RoomDO extends DurableObject {
  #getLayer() {
    const broadcastLayer = makeWsBroadcastLayer(() =>
      this.ctx.getWebSockets() as unknown as WebSocket[],
    )

    const repositories = Layer.mergeAll(
      PlayerRepositoryLive,
      GameRepositoryLive,
      RoleRepositoryLive,
      QuizRepositoryLive,
    )

    const services = Layer.mergeAll(
      PlayerServiceLive,
      GameServiceLive,
      WhoAmIEngineLive,
    )

    return services.pipe(
      Layer.provide(repositories),
      Layer.provideMerge(broadcastLayer),
    )
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    if (request.headers.get("Upgrade") === "websocket") {
      const userId = url.searchParams.get("userId")
      if (!userId) return new Response("Missing userId", { status: 400 })

      const pair = new WebSocketPair()
      const [client, server] = Object.values(pair)
      server.serializeAttachment({ userId })
      this.ctx.acceptWebSocket(server)

      try {
        await runWithLayer(handleConnect(userId), this.#getLayer())
      } catch (e) {
        server.close()
        return new Response(String(e), { status: 403 })
      }

      return new Response(null, { status: 101, webSocket: client })
    }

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
      if (result) ws.send(JSON.stringify(result))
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
