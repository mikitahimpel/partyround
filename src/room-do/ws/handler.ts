import { Effect, Schema } from "effect"
import { GameEngine, GameError } from "@party-games/server-core"
import { PlayerService } from "../services/player-service.js"
import { GameService } from "../services/game-service.js"
import { WsBroadcast } from "../services/ws-broadcast.js"
import { ClientMessage } from "@party-games/schema/ws/client-message"

/**
 * Handle an incoming WebSocket message.
 * Dispatches to the game engine or player service based on message type.
 */
export const handleWsMessage = (userId: string, raw: string) =>
  Effect.gen(function* () {
    const parsed = JSON.parse(raw)
    const msg = yield* Schema.decode(ClientMessage)(parsed)

    if (msg.type === "action") {
      const engine = yield* GameEngine
      const result = yield* engine.handleAction({
        action: msg.action,
        payload: msg.payload,
        userId,
      }).pipe(
        Effect.catchTag("GameError", (e) =>
          Effect.succeed({ error: e.message, code: e.code }),
        ),
      )
      return result
    }

    if (msg.type === "ai-chat") {
      // TODO: Phase 5 — forward to AI quiz generator
      return { type: "ai-chat" as const, content: "AI features coming soon!", role: "assistant" as const }
    }

    // mutation type — handled by TanStack DB sync
    return { type: "ack" as const, transactionId: (msg as any).transactionId ?? "unknown" }
  })

/**
 * Handle player connection (WebSocket open).
 */
export const handleConnect = (userId: string) =>
  Effect.gen(function* () {
    const playerSvc = yield* PlayerService
    const gameSvc = yield* GameService
    const broadcast = yield* WsBroadcast

    const existingPlayers = yield* playerSvc.getAll()
    const existing = existingPlayers.find((p) => p.userId === userId)

    if (existing) {
      // Reconnecting — reset status
      const updated = yield* playerSvc.updateStatus({ userId, status: "not-ready" })
      yield* broadcast.broadcast({ type: "sync", entity: "player", action: "update", data: updated })
      return updated
    }

    const isFirst = existingPlayers.length === 0

    if (isFirst) {
      // First player — create game + player as admin
      yield* gameSvc.create()
      const player = yield* playerSvc.create({ userId, isAdmin: true })
      yield* broadcast.broadcast({ type: "sync", entity: "player", action: "insert", data: player })
      return player
    }

    // Joining — verify game is in waiting state
    const game = yield* gameSvc.get()
    if (game.status !== "waiting") {
      return yield* Effect.fail(new GameError("Room is not accepting players", "CONNECTION_NOT_ALLOWED"))
    }

    const player = yield* playerSvc.create({ userId, isAdmin: false })
    yield* broadcast.broadcast({ type: "sync", entity: "player", action: "insert", data: player })
    return player
  })

/**
 * Handle player disconnection (WebSocket close).
 */
export const handleDisconnect = (userId: string) =>
  Effect.gen(function* () {
    const playerSvc = yield* PlayerService
    const broadcast = yield* WsBroadcast
    const updated = yield* playerSvc.updateStatus({ userId, status: "disconnected" })
    yield* broadcast.broadcast({ type: "sync", entity: "player", action: "update", data: updated })
  })
