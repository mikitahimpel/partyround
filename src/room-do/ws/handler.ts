import { Effect, Schema } from "effect"
import { GameEngine, GameError } from "@party-games/server-core"
import { PlayerService } from "../services/player-service.js"
import { GameService } from "../services/game-service.js"
import { WsBroadcast } from "../services/ws-broadcast.js"
import { ClientMessage } from "@party-games/schema/ws/client-message"

export const handleWsMessage = (userId: string, raw: string) =>
  Effect.gen(function* () {
    const parsed = JSON.parse(raw)
    const msg = yield* Schema.decode(ClientMessage)(parsed)

    if (msg.type === "action") {
      const engine = yield* GameEngine
      return yield* engine.handleAction({
        action: msg.action,
        payload: msg.payload,
        userId,
      }).pipe(
        Effect.catchTag("GameError", (e) =>
          Effect.succeed({ error: e.message, code: e.code }),
        ),
      )
    }

    if (msg.type === "ai-chat") {
      return { type: "ai-chat" as const, content: "AI features coming soon!", role: "assistant" as const }
    }

    return { type: "ack" as const, transactionId: (msg as any).transactionId ?? "unknown" }
  })

export const handleConnect = (userId: string) =>
  Effect.gen(function* () {
    const playerService = yield* PlayerService
    const gameService = yield* GameService
    const broadcast = yield* WsBroadcast

    const existingPlayers = yield* playerService.getAll()
    const existing = existingPlayers.find((p) => p.userId === userId)

    if (existing) {
      const updated = yield* playerService.updateStatus({ userId, status: "not-ready" })
      yield* broadcast.broadcast({ type: "sync", entity: "player", action: "update", data: updated })
      return updated
    }

    const isFirst = existingPlayers.length === 0

    if (isFirst) {
      yield* gameService.create()
      const player = yield* playerService.create({ userId, isAdmin: true })
      yield* broadcast.broadcast({ type: "sync", entity: "player", action: "insert", data: player })
      return player
    }

    const game = yield* gameService.get()
    if (game.status !== "waiting") {
      return yield* Effect.fail(new GameError({ message: "Room is not accepting players", code: "CONNECTION_NOT_ALLOWED" }))
    }

    const player = yield* playerService.create({ userId, isAdmin: false })
    yield* broadcast.broadcast({ type: "sync", entity: "player", action: "insert", data: player })
    return player
  })

export const handleDisconnect = (userId: string) =>
  Effect.gen(function* () {
    const playerService = yield* PlayerService
    const broadcast = yield* WsBroadcast
    const updated = yield* playerService.updateStatus({ userId, status: "disconnected" })
    yield* broadcast.broadcast({ type: "sync", entity: "player", action: "update", data: updated })
  })
