import { Effect, Schema } from "effect";
import { GameEngine, GameError } from "@partyround/schema";
import { PlayerService } from "./player-service";
import { GameService } from "./game-service";
import { WsBroadcast } from "./ws-broadcast";
import { ClientMessage } from "@partyround/schema/ws/client-message";

const ADMIN_ACTIONS = new Set([
  "start",
  "next-round",
  "end-game",
  "create-teams",
  "load-questions",
  "start-quiz",
  "configure-quiz",
]);

export const handleWsMessage = (userId: string, raw: string, roomOwnerId?: string) =>
  Effect.gen(function* () {
    yield* Effect.logDebug(`WS message from ${userId}`);
    const parsed = JSON.parse(raw);
    const msg = yield* Schema.decode(ClientMessage)(parsed);

    if (msg.type === "action") {
      yield* Effect.log(`Action: ${msg.action} from ${userId}`);

      const playerService = yield* PlayerService;
      const players = yield* playerService.getAll();
      const player = players.find((p) => p.userId === userId);

      if (!player || player.status === "disconnected") {
        return {
          type: "error" as const,
          code: "PLAYER_NOT_FOUND",
          message: "Player is not connected to the game",
          action: msg.action,
        };
      }

      const isAdmin = roomOwnerId ? userId === roomOwnerId : player.isAdmin;
      if (ADMIN_ACTIONS.has(msg.action) && !isAdmin) {
        return {
          type: "error" as const,
          code: "UNAUTHORIZED",
          message: "Only the admin can perform this action",
          action: msg.action,
        };
      }

      const engine = yield* GameEngine;
      return yield* engine.handleAction({ action: msg.action, payload: msg.payload, userId }).pipe(
        Effect.catchTag("GameError", (e) =>
          Effect.as(Effect.logError(`Game error: ${e.code} - ${e.message}`), {
            type: "error" as const,
            code: e.code,
            message: e.message,
            action: msg.action,
          }),
        ),
      );
    }

    if (msg.type === "ai-chat") {
      yield* Effect.log("AI chat request");
      return {
        type: "ai-chat" as const,
        content: "AI features coming soon!",
        role: "assistant" as const,
      };
    }

    return {
      type: "ack" as const,
      transactionId: msg.type === "mutation" ? msg.transactionId : "unknown",
    };
  });

export const handleConnect = (userId: string, roomOwnerId: string) =>
  Effect.gen(function* () {
    yield* Effect.log(`Player connecting: ${userId}`);
    const playerService = yield* PlayerService;
    const gameService = yield* GameService;
    const broadcast = yield* WsBroadcast;
    const isRoomOwner = userId === roomOwnerId;

    const existingPlayers = yield* playerService.getAll();
    const existing = existingPlayers.find((p) => p.userId === userId);

    if (existing) {
      yield* Effect.log(`Player reconnecting: ${userId}`);
      const updated = yield* playerService.updateStatus({ userId, status: "not-ready" });
      yield* broadcast.broadcast({
        type: "sync",
        entity: "player",
        action: "insert",
        data: updated,
      });
      return updated;
    }

    if (existingPlayers.length === 0) {
      yield* Effect.log(`First player, creating game. Owner: ${roomOwnerId}`);
      yield* gameService.create();
    } else {
      const game = yield* gameService.get();
      if (game.status !== "waiting") {
        yield* Effect.logError(`Connection rejected: room not accepting players`);
        return yield* Effect.fail(
          new GameError({
            message: "Room is not accepting players",
            code: "CONNECTION_NOT_ALLOWED",
          }),
        );
      }
    }

    yield* Effect.log(`Player joined: ${userId} (${existingPlayers.length + 1} players)`);
    const player = yield* playerService.create({ userId, isAdmin: isRoomOwner });
    yield* broadcast.broadcast({ type: "sync", entity: "player", action: "insert", data: player });
    return player;
  });

export const handleDisconnect = (userId: string) =>
  Effect.gen(function* () {
    yield* Effect.log(`Player disconnecting: ${userId}`);
    const playerService = yield* PlayerService;
    const broadcast = yield* WsBroadcast;
    const updated = yield* playerService.updateStatus({ userId, status: "disconnected" });
    yield* broadcast.broadcast({
      type: "sync",
      entity: "player",
      action: "delete",
      data: updated,
    });
  });
