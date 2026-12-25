import { Effect, Schema } from "effect";
import type { Game, Player, Room } from "@partyround/schema";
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

const JOINABLE_ROOM_STATUSES = new Set<Room["status"]>(["created", "open"]);

type RoomAdmissionOptions = {
  readonly roomStatus?: Room["status"];
  readonly maxPlayers?: number;
  readonly roomOwnerId?: string;
  readonly displayName?: string;
};

type AdmissionCode = "ROOM_NOT_ACCEPTING_PLAYERS" | "ROOM_FULL" | "GAME_NOT_WAITING";

export type RoomAdmission = {
  readonly allowed: boolean;
  readonly code?: AdmissionCode;
  readonly message?: string;
  readonly activePlayers: number;
  readonly maxPlayers?: number;
  readonly roomStatus?: Room["status"];
  readonly gameStatus?: Game["status"] | null;
};

export type RoomSocketAttachment = {
  readonly userId?: string;
  readonly connectionId?: string;
};

const activePlayers = (players: ReadonlyArray<Player>) =>
  players.filter((p) => p.status !== "disconnected");

const activeNonOwnerCount = (players: ReadonlyArray<Player>, roomOwnerId?: string) =>
  roomOwnerId === undefined
    ? players.length
    : players.filter((p) => p.userId !== roomOwnerId).length;

const nonOwnerCapacity = (maxPlayers?: number, roomOwnerId?: string) => {
  if (maxPlayers === undefined) return undefined;
  if (roomOwnerId === undefined) return maxPlayers;
  return Math.max(0, maxPlayers - 1);
};

const isNonOwnerCapacityFull = ({
  activePlayerCount,
  activeNonOwnerPlayerCount,
  isRoomOwner,
  maxPlayers,
  roomOwnerId,
}: {
  readonly activePlayerCount: number;
  readonly activeNonOwnerPlayerCount: number;
  readonly isRoomOwner: boolean;
  readonly maxPlayers?: number;
  readonly roomOwnerId?: string;
}) => {
  if (isRoomOwner || maxPlayers === undefined) return false;
  const capacity = nonOwnerCapacity(maxPlayers, roomOwnerId);
  const count = roomOwnerId === undefined ? activePlayerCount : activeNonOwnerPlayerCount;
  return capacity !== undefined && count >= capacity;
};

const evaluateNewPlayerAdmission = ({
  activePlayerCount,
  activeNonOwnerPlayerCount,
  gameStatus,
  isRoomOwner = false,
  maxPlayers,
  roomOwnerId,
  roomStatus,
}: {
  readonly activePlayerCount: number;
  readonly activeNonOwnerPlayerCount: number;
  readonly gameStatus?: Game["status"] | null;
  readonly isRoomOwner?: boolean;
} & RoomAdmissionOptions): RoomAdmission => {
  if (roomStatus !== undefined && !JOINABLE_ROOM_STATUSES.has(roomStatus)) {
    return {
      allowed: false,
      code: "ROOM_NOT_ACCEPTING_PLAYERS",
      message: "Room is not accepting players",
      activePlayers: activePlayerCount,
      maxPlayers,
      roomStatus,
      gameStatus,
    };
  }

  if (
    isNonOwnerCapacityFull({
      activePlayerCount,
      activeNonOwnerPlayerCount,
      isRoomOwner,
      maxPlayers,
      roomOwnerId,
    })
  ) {
    return {
      allowed: false,
      code: "ROOM_FULL",
      message: "Room is full",
      activePlayers: activePlayerCount,
      maxPlayers,
      roomStatus,
      gameStatus,
    };
  }

  if (gameStatus !== undefined && gameStatus !== null && gameStatus !== "waiting") {
    return {
      allowed: false,
      code: "GAME_NOT_WAITING",
      message: "Room is not accepting players",
      activePlayers: activePlayerCount,
      maxPlayers,
      roomStatus,
      gameStatus,
    };
  }

  return {
    allowed: true,
    activePlayers: activePlayerCount,
    maxPlayers,
    roomStatus,
    gameStatus,
  };
};

const evaluateReconnectAdmission = ({
  activePlayerCount,
  activeNonOwnerPlayerCount,
  gameStatus,
  isRoomOwner = false,
  maxPlayers,
  roomOwnerId,
  roomStatus,
}: {
  readonly activePlayerCount: number;
  readonly activeNonOwnerPlayerCount: number;
  readonly gameStatus?: Game["status"] | null;
  readonly isRoomOwner?: boolean;
} & RoomAdmissionOptions): RoomAdmission => {
  if (roomStatus === "completed" || roomStatus === "archived" || gameStatus === "finished") {
    return {
      allowed: false,
      code: "ROOM_NOT_ACCEPTING_PLAYERS",
      message: "Room is not accepting players",
      activePlayers: activePlayerCount,
      maxPlayers,
      roomStatus,
      gameStatus,
    };
  }

  if (
    isNonOwnerCapacityFull({
      activePlayerCount,
      activeNonOwnerPlayerCount,
      isRoomOwner,
      maxPlayers,
      roomOwnerId,
    })
  ) {
    return {
      allowed: false,
      code: "ROOM_FULL",
      message: "Room is full",
      activePlayers: activePlayerCount,
      maxPlayers,
      roomStatus,
      gameStatus,
    };
  }

  return {
    allowed: true,
    activePlayers: activePlayerCount,
    maxPlayers,
    roomStatus,
    gameStatus,
  };
};

const admissionError = (admission: RoomAdmission) =>
  new GameError({
    message: admission.message ?? "Room is not accepting players",
    code: admission.code === "ROOM_FULL" ? "ROOM_FULL" : "CONNECTION_NOT_ALLOWED",
  });

export const shouldMarkPlayerDisconnected = ({
  closingConnectionId,
  openConnections,
  userId,
}: {
  readonly closingConnectionId?: string;
  readonly openConnections: ReadonlyArray<RoomSocketAttachment>;
  readonly userId: string;
}) =>
  !openConnections.some((connection) => {
    if (connection.userId !== userId) return false;
    if (closingConnectionId !== undefined && connection.connectionId === closingConnectionId) {
      return false;
    }
    return true;
  });

export const getRoomAdmission = (options: RoomAdmissionOptions) =>
  Effect.gen(function* () {
    const playerService = yield* PlayerService;
    const gameService = yield* GameService;
    const existingPlayers = yield* playerService.getAll();
    const currentPlayers = activePlayers(existingPlayers);
    let gameStatus: Game["status"] | null = null;

    if (existingPlayers.length > 0) {
      const game = yield* gameService
        .get()
        .pipe(Effect.catchTag("GameNotFoundError", () => Effect.succeed(null)));
      gameStatus = game?.status ?? null;
    }

    return evaluateNewPlayerAdmission({
      ...options,
      activePlayerCount: currentPlayers.length,
      activeNonOwnerPlayerCount: activeNonOwnerCount(currentPlayers, options.roomOwnerId),
      gameStatus,
      isRoomOwner: false,
    });
  });

export const authorizeStateAccess = (userId: string, roomOwnerId: string) =>
  Effect.gen(function* () {
    if (userId === roomOwnerId) return true;

    const playerService = yield* PlayerService;
    const player = yield* playerService.getByUserId(userId);
    if (player && player.status !== "disconnected") return true;

    return yield* Effect.fail(
      new GameError({
        message: "Not allowed for this room",
        code: "UNAUTHORIZED",
      }),
    );
  });

export const handleWsMessage = (userId: string, raw: string, roomOwnerId?: string) =>
  Effect.gen(function* () {
    yield* Effect.logDebug(`WS message from ${userId}`);
    const parsed = JSON.parse(raw);
    const msg = yield* Schema.decodeUnknownEffect(ClientMessage)(parsed);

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

export const handleConnect = (
  userId: string,
  roomOwnerId: string,
  options: RoomAdmissionOptions = {},
) =>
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
      if (existing.status === "disconnected") {
        const currentPlayers = activePlayers(existingPlayers);
        const game = yield* gameService
          .get()
          .pipe(Effect.catchTag("GameNotFoundError", () => Effect.succeed(null)));
        const admission = evaluateReconnectAdmission({
          ...options,
          roomOwnerId,
          isRoomOwner,
          activePlayerCount: currentPlayers.length,
          activeNonOwnerPlayerCount: activeNonOwnerCount(currentPlayers, roomOwnerId),
          gameStatus: game?.status ?? null,
        });
        if (!admission.allowed) {
          yield* Effect.logError(`Reconnect rejected: ${admission.message}`);
          return yield* Effect.fail(admissionError(admission));
        }
      }

      const updated = yield* playerService.updateStatus({ userId, status: "not-ready" });
      yield* broadcast.broadcast({
        type: "sync",
        entity: "player",
        action: "insert",
        data: updated,
      });
      return updated;
    }

    let gameStatus: Game["status"] | null = null;
    const currentPlayers = activePlayers(existingPlayers);
    if (existingPlayers.length === 0) {
      const admission = evaluateNewPlayerAdmission({
        ...options,
        roomOwnerId,
        isRoomOwner,
        activePlayerCount: 0,
        activeNonOwnerPlayerCount: 0,
        gameStatus,
      });
      if (!admission.allowed) {
        yield* Effect.logError(`Connection rejected: ${admission.message}`);
        return yield* Effect.fail(admissionError(admission));
      }
      yield* Effect.log(`First player, creating game. Owner: ${roomOwnerId}`);
      yield* gameService.create();
    } else {
      const game = yield* gameService.get();
      gameStatus = game.status;
      const admission = evaluateNewPlayerAdmission({
        ...options,
        roomOwnerId,
        isRoomOwner,
        activePlayerCount: currentPlayers.length,
        activeNonOwnerPlayerCount: activeNonOwnerCount(currentPlayers, roomOwnerId),
        gameStatus,
      });
      if (!admission.allowed) {
        yield* Effect.logError(`Connection rejected: ${admission.message}`);
        return yield* Effect.fail(admissionError(admission));
      }
    }

    yield* Effect.log(`Player joined: ${userId} (${existingPlayers.length + 1} players)`);
    const player = yield* playerService.create({
      userId,
      isAdmin: isRoomOwner,
      displayName: options.displayName,
    });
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
